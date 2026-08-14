/**
 * Court surface physical parameters & aesthetics for famous tournament venues.
 */
export const CourtSurfaces = {
  NEW_YORK: {
    id: 'NEW_YORK',
    name: 'New York City',
    venue: 'Arthur Ashe / Flushing Meadows',
    landmark: 'Manhattan Skyline & Empire State',
    surfaceType: 'Hard Court (DecoTurf)',
    // Physics constants
    restitution: 0.76,       // Normal bounce elasticity
    friction: 0.52,          // Surface tangential friction
    spinTransfer: 0.45,      // How much spin converts to kick/skid
    ballDeceleration: 0.98,  // Post-bounce forward speed retention
    // Visual theme
    courtColor: 0x1d4ed8,    // US Open DecoTurf Blue
    outerCourtColor: 0x15803d,// Classic Green Surrounds
    lineColor: 0xffffff,
    skyboxTime: 'night_twilight',
    skyColorTop: 0x0a1128,
    skyColorBottom: 0x1e293b,
    sunLightColor: 0xffeedd,
    sunIntensity: 1.2,
    ambientColor: 0x334155,
    ambientIntensity: 0.8,
    fogDensity: 0.003,
    fogColor: 0x0f172a,
    description: 'Fast-paced hard court with true high bounce and crisp audio. Iconic NYC night skyline backdrop.'
  },

  LOS_ANGELES: {
    id: 'LOS_ANGELES',
    name: 'Los Angeles',
    venue: 'Sunset Beverly Hills Club',
    landmark: 'Golden Hour Palm Groves & Hills',
    surfaceType: 'Red Clay Court',
    // Physics constants
    restitution: 0.82,       // Clay gives high kicking topspin
    friction: 0.68,          // High surface friction slows horizontal velocity
    spinTransfer: 0.70,      // Heavy spin reaction
    ballDeceleration: 0.92,  // Substantial deceleration on slide
    dustParticles: true,
    // Visual theme
    courtColor: 0xc2410c,    // Terracotta Clay Red
    outerCourtColor: 0x9a3412,// Deep Brick Red
    lineColor: 0xf8fafc,
    skyboxTime: 'golden_sunset',
    skyColorTop: 0x431407,
    skyColorBottom: 0xf97316,
    sunLightColor: 0xffedd5,
    sunIntensity: 1.6,
    ambientColor: 0x7c2d12,
    ambientIntensity: 0.9,
    fogDensity: 0.004,
    fogColor: 0x451a03,
    description: 'Slow, high-kick red clay favoring patient grinders and heavy topspin angles during California golden hour.'
  },

  SEATTLE: {
    id: 'SEATTLE',
    name: 'Seattle',
    venue: 'Emerald Sound Tennis Stadium',
    landmark: 'Space Needle & Evergreen Mountains',
    surfaceType: 'Lush Grass Court',
    // Physics constants
    restitution: 0.64,       // Low skid bounce
    friction: 0.38,          // Slick surface with low friction
    spinTransfer: 0.35,      // Slice skids low and fast
    ballDeceleration: 0.99,  // Maintains fast forward pace
    // Visual theme
    courtColor: 0x15803d,    // Emerald Grass
    outerCourtColor: 0x166534,// Deep Forest Green
    lineColor: 0xffffff,
    skyboxTime: 'misty_twilight',
    skyColorTop: 0x0f172a,
    skyColorBottom: 0x334155,
    sunLightColor: 0xdbeafe,
    sunIntensity: 1.1,
    ambientColor: 0x1e293b,
    ambientIntensity: 0.85,
    fogDensity: 0.006,
    fogColor: 0x1e293b,
    description: 'Fast, slick grass surface where backhand slices stay low and aggressive serve-and-volley tactics excel.'
  },

  DALLAS: {
    id: 'DALLAS',
    name: 'Dallas',
    venue: 'Lone Star Modern Arena',
    landmark: 'Downtown Towers & Reunion Sphere',
    surfaceType: 'Championship Acrylic',
    // Physics constants
    restitution: 0.74,
    friction: 0.49,
    spinTransfer: 0.48,
    ballDeceleration: 0.97,
    // Visual theme
    courtColor: 0x0284c7,    // Sky Cyan
    outerCourtColor: 0x1e293b,// Slate Navy
    lineColor: 0xffffff,
    skyboxTime: 'clear_night',
    skyColorTop: 0x030712,
    skyColorBottom: 0x0f172a,
    sunLightColor: 0xffffff,
    sunIntensity: 1.4,
    ambientColor: 0x1e293b,
    ambientIntensity: 0.75,
    fogDensity: 0.002,
    fogColor: 0x030712,
    description: 'Balanced acrylic hard court under modern stadium spotlights with ultra-crisp acoustics and true bounce.'
  }
};
