# Event Horizon: The Unknown — v0.1
Browser pre-alpha. No deliberate defects.
FR-001: Main menu: Start, Controls, Settings, version. FR-002: WASD/arrows and mobile joystick; Esc/pause; controls view from menu and pause; no remapping.
FR-003: Walls block movement. FR-004: automatic closest living enemy within 350 px, reacquired for every shot, no manual targeting, no target means no shot.
FR-005: Projectile deals 20 HP, interval 0.5 s. Player 100 HP, speed 180 px/s.
FR-006: Infected 40 HP, 10 contact damage, 90 px/s. Crawler 20 HP, 5 contact damage, 150 px/s.
FR-007: Contact damage; invulnerability 0.65 s (implementation default). FR-008: zero HP kills enemy. FR-009: count kills.
FR-010: Player HP <= 0 ends simulation, shows death message and result. FR-011: pause and resume.
FR-012: result includes outcome, time, kills, damage dealt/received, repeat, main menu.
FR-013: repeat starts a new run. FR-014: surviving 5 minutes auto-wins, stops simulation regardless of remaining enemies.
FR-015: master/music/effects 0–100%, visual effects low/medium/high, camera shake toggle, reset defaults, return. Defaults 100/70/80, medium, shake on.
Out of scope: progression, sanity, mutations, bosses, saving runs. Settings saved locally. Native Canvas/JS prototype; no framework dependency.
