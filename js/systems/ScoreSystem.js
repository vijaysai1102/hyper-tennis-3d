export class ScoreSystem {
  constructor(onScoreChangeCallback, onMatchEndCallback) {
    this.onScoreChange = onScoreChangeCallback;
    this.onMatchEnd = onMatchEndCallback;

    this.resetMatch();
  }

  resetMatch() {
    this.points = [0, 0]; // [player, ai] (0='0', 1='15', 2='30', 3='40', 4='AD')
    this.games = [0, 0];
    this.sets = [0, 0];
    this.server = 'player'; // 'player' | 'ai'
    this.serveSide = 'deuce'; // 'deuce' (right) | 'ad' (left)
    this.serveCount = 1; // 1st serve or 2nd serve
    this.isTiebreak = false;
    this.tiebreakPoints = [0, 0];
    this.currentRallyLength = 0;

    // Detailed Match Stats
    this.stats = {
      player: { aces: 0, doubleFaults: 0, winners: 0, errors: 0, firstServesTotal: 0, firstServesIn: 0, maxSpeedMph: 0 },
      ai: { aces: 0, doubleFaults: 0, winners: 0, errors: 0, firstServesTotal: 0, firstServesIn: 0, maxSpeedMph: 0 },
      longestRally: 0
    };

    this.notifyScore();
  }

  notifyScore() {
    if (this.onScoreChange) {
      this.onScoreChange({
        points: this.isTiebreak ? this.tiebreakPoints : this.points,
        pointDisplay: this.getPointDisplay(),
        games: this.games,
        sets: this.sets,
        server: this.server,
        serveSide: this.serveSide,
        serveCount: this.serveCount,
        isTiebreak: this.isTiebreak,
        stats: this.stats
      });
    }
  }

  getPointDisplay() {
    if (this.isTiebreak) {
      return [`${this.tiebreakPoints[0]}`, `${this.tiebreakPoints[1]}`];
    }

    const p0 = this.points[0];
    const p1 = this.points[1];

    if (p0 >= 3 && p1 >= 3) {
      if (p0 === p1) return ['40', '40']; // Deuce
      if (p0 > p1) return ['AD', '40'];
      return ['40', 'AD'];
    }

    const scoreLabels = ['0', '15', '30', '40'];
    return [scoreLabels[p0] || '0', scoreLabels[p1] || '0'];
  }

  /**
   * Award point to winner ('player' | 'ai') with reason ('winner', 'ace', 'error', 'fault')
   */
  awardPoint(winner, reason = 'winner') {
    const winnerIdx = winner === 'player' ? 0 : 1;
    const loserIdx = winner === 'player' ? 1 : 0;
    const winnerKey = winner;
    const loserKey = winner === 'player' ? 'ai' : 'player';

    // Update Rally stats
    if (this.currentRallyLength > this.stats.longestRally) {
      this.stats.longestRally = this.currentRallyLength;
    }
    this.currentRallyLength = 0;

    if (reason === 'ace') {
      this.stats[winnerKey].aces++;
    } else if (reason === 'winner') {
      this.stats[winnerKey].winners++;
    } else if (reason === 'error') {
      this.stats[loserKey].errors++;
    }

    if (this.isTiebreak) {
      this.awardTiebreakPoint(winnerIdx);
    } else {
      this.awardRegularPoint(winnerIdx, loserIdx);
    }

    // Reset serve state for next point
    this.serveCount = 1;
    this.toggleServeSide();
    this.notifyScore();
  }

  awardRegularPoint(wIdx, lIdx) {
    const pW = this.points[wIdx];
    const pL = this.points[lIdx];

    if (pW === 3 && pL < 3) {
      // Game won
      this.winGame(wIdx);
    } else if (pW >= 3 && pL >= 3) {
      if (pW === pL) {
        this.points[wIdx]++; // Advantage
      } else if (pW > pL) {
        this.winGame(wIdx); // Game won from Ad
      } else {
        this.points[lIdx]--; // Back to Deuce
      }
    } else {
      this.points[wIdx]++;
    }
  }

  awardTiebreakPoint(wIdx) {
    this.tiebreakPoints[wIdx]++;
    const tpW = this.tiebreakPoints[wIdx];
    const tpL = this.tiebreakPoints[1 - wIdx];

    if (tpW >= 7 && tpW - tpL >= 2) {
      this.winGame(wIdx);
    } else {
      // In tiebreak, server swaps after point 1, then every 2 points
      const totalPoints = this.tiebreakPoints[0] + this.tiebreakPoints[1];
      if (totalPoints % 2 === 1) {
        this.server = this.server === 'player' ? 'ai' : 'player';
      }
    }
  }

  winGame(wIdx) {
    this.games[wIdx]++;
    this.points = [0, 0];
    this.tiebreakPoints = [0, 0];

    const gW = this.games[wIdx];
    const gL = this.games[1 - wIdx];

    if (this.isTiebreak || (gW >= 6 && gW - gL >= 2)) {
      // Set won!
      this.sets[wIdx]++;
      this.games = [0, 0];
      this.isTiebreak = false;

      if (this.sets[wIdx] >= 1) { // 1-set championship or match win
        if (this.onMatchEnd) {
          this.onMatchEnd(wIdx === 0 ? 'PLAYER' : 'PRO COMPUTER');
        }
      }
    } else if (gW === 6 && gL === 6) {
      // Tiebreak trigger at 6-6
      this.isTiebreak = true;
      this.tiebreakPoints = [0, 0];
    }

    // Switch server
    this.server = this.server === 'player' ? 'ai' : 'player';
  }

  toggleServeSide() {
    this.serveSide = this.serveSide === 'deuce' ? 'ad' : 'deuce';
  }

  registerFault(serverKey) {
    if (this.serveCount === 1) {
      this.serveCount = 2; // Second serve
      this.notifyScore();
      return 'FAULT';
    } else {
      // Double fault -> Point to receiver
      this.stats[serverKey].doubleFaults++;
      const receiver = serverKey === 'player' ? 'ai' : 'player';
      this.awardPoint(receiver, 'error');
      return 'DOUBLE_FAULT';
    }
  }

  /**
   * Evaluates court line bounds for a ball bounce impact.
   * Returns: { inBounds: boolean, isCloseCall: boolean, distToLineCm: number, reason: string }
   */
  checkBallLanding(x, z, isServe = false, serverSide = 'player') {
    const SINGLES_X = 4.115;
    const BASELINE_Z = 11.885;
    const SERVICE_Z = 6.40;

    if (isServe) {
      // Service Box Validation
      // Server from -Z serves into opponent (+Z) box: [0, 6.40]
      // Deuce court serve targets left box (X: -4.115 to 0), Ad court targets right box (X: 0 to 4.115)
      let targetXMin = 0, targetXMax = SINGLES_X;
      let targetZMin = 0, targetZMax = SERVICE_Z;

      if (serverSide === 'player') {
        targetZMin = 0.0;
        targetZMax = SERVICE_Z;
        if (this.serveSide === 'deuce') {
          targetXMin = -SINGLES_X;
          targetXMax = 0.0;
        } else {
          targetXMin = 0.0;
          targetXMax = SINGLES_X;
        }
      } else {
        // AI serves into player side (-Z)
        targetZMin = -SERVICE_Z;
        targetZMax = 0.0;
        if (this.serveSide === 'deuce') {
          targetXMin = 0.0;
          targetXMax = SINGLES_X;
        } else {
          targetXMin = -SINGLES_X;
          targetXMax = 0.0;
        }
      }

      const inX = x >= targetXMin - 0.03 && x <= targetXMax + 0.03;
      const inZ = z >= targetZMin - 0.03 && z <= targetZMax + 0.03;
      const inBounds = inX && inZ;

      const distEdge = Math.min(
        Math.abs(x - targetXMin), Math.abs(x - targetXMax),
        Math.abs(z - targetZMin), Math.abs(z - targetZMax)
      );

      return {
        inBounds,
        isCloseCall: distEdge < 0.12,
        distToLineCm: Math.round(distEdge * 100),
        reason: inBounds ? 'GOOD_SERVE' : 'SERVICE_FAULT'
      };
    }

    // Regular Rally Boundary Validation (Singles court)
    const inX = Math.abs(x) <= SINGLES_X + 0.03;
    const inZ = Math.abs(z) <= BASELINE_Z + 0.03;
    const inBounds = inX && inZ;

    const distEdgeX = Math.abs(Math.abs(x) - SINGLES_X);
    const distEdgeZ = Math.abs(Math.abs(z) - BASELINE_Z);
    const minEdgeDist = Math.min(distEdgeX, distEdgeZ);

    return {
      inBounds,
      isCloseCall: minEdgeDist < 0.10,
      distToLineCm: Math.round(minEdgeDist * 100),
      reason: inBounds ? 'IN' : 'OUT'
    };
  }
}
