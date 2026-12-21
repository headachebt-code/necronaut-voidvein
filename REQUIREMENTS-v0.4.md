# VOIDVEIN — v0.4 Pre-Alpha
EH-004: HUD sanity panel overlays and hides player at top-left. Reported in v0.3 on OnePlus 13 / Android 15 / Chrome.
Steps: start run; move into screen top-left under sanity panel; check character visibility.
Actual: HUD hides character. Expected: player stays visible at all points on arena. Severity Major, Priority High provisional; reproducibility not quantified.
Fix: top stats/sanity and lower XP/dash controls occupy reserved layout rows outside canvas, not an overlay. Mobile retest pending.
FR-033 Dash: Space, Shift, or on-screen button. Follows current movement direction or most recent direction (defaults right). Speed 720 px/s for 0.18 s (129.6 px maximum). Ends on wall; cannot pass through obstacles. Ignores enemy attacks for dash's active frame. Cooldown 3 seconds from activation, pauses with simulation. No HP, XP or sanity cost. No effect on enemies. Dash unaffected by sanity/zone speed modifiers. Reset on new run.
FR-034 Charger (Таран): 65 HP, movement 80 px/s; first appears around 00:08. Within 245 px and clear path, stops and locks direction; warning line for 0.75 s, then charges at 420 px/s for 0.6 s or until wall. 18 HP damage at most once per charge; cooldown 2.8 s after attack. No passive contact damage. Can be killed during telegraph.
FR-035 Spitter (Плевун): 45 HP, 72 px/s; first appears around 00:18. Within 320 px and clear path, locks aim, warns for 0.68 s, fires projectile speed 285 px/s with 1.8 s life, 12 HP damage. Projectile blocked by wall, removed on player contact; dash prevents damage. Attack cooldown 2.6 s. No passive contact damage. Can be killed during warning.
FR-036 Additional special foes appear randomly after 00:20 along standard enemies. Telegraph and projectile have distinct visual color and sounds. Timers/hostile projectiles freeze during pauses/upgrades. New run resets all temporary attack and dash state.
Old build at /v03/. No intentional defects. Values provisional.
