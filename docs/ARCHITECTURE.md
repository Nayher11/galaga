# Architecture and acceptance checklist

```mermaid
flowchart TD
    A[MainActivity] --> B[GalagaGameScreen - Compose UI]
    B --> C[GameManager]
    C --> D[GameState and Models]
    C --> E[Enemy / projectile / boss / power-up rules]
    B --> F[GameAudio]
    B --> G[ScoreRepository]
    G --> H[Android DataStore]
```

## Responsibility boundaries

- **UI (`ui/`):** draws the current snapshot, collects touch input, and exposes menu/pause/settings/records screens.
- **GameManager:** owns gameplay state transitions and deterministic update rules. It handles player/enemy movement, projectile creation, collisions, damage, temporary invulnerability, levels, boss phases, rewards and scoring.
- **Models:** represent player, enemies, projectiles, power-ups, boss, status and game records.
- **Audio:** generates short sound cues and an original looping chiptune locally.
- **Persistence:** stores best score and the 20 highest-scoring runs on-device.

## PDF backlog coverage

| Story | Implementation area | Coverage |
|---|---|---|
| HU-01 Architecture | model, controller, ui, audio, data | Modular separation |
| HU-02 Shooting | GameManager.fire/update | Auto and manual fire, bounded cooldown, projectile cleanup |
| HU-03 Collisions | GameManager.update | Projectile/enemy, enemy/player, boss hit detection |
| HU-04 Lives/states | GameStatus, Player | Lives, invulnerability, pause, restart, game over, victory |
| HU-05 Score/records | GameManager, ScoreRepository | Points, best score, local leaderboard |
| HU-06 Enemy types | EnemyKind, GameManager | Basic, fast, armored, hunter behaviors |
| HU-07 Progression | GameManager | Increasing waves and difficulty |
| HU-08 Power-ups | PowerUpKind, GameManager | Rapid fire, shield, triple shot, extra life |
| HU-09 Bosses | Boss, GameManager | Health, movement, phases, attacks, weak point, reward |
| HU-10 UI/UX | GalagaGameScreen | Menu, HUD, touch controls, pause, records, settings |
| HU-11 Visual/audio | Canvas, GameAudio | Starfield, neon entities, generated sound and music |
| HU-12 Persistence | ScoreRepository | Run history, top scores, best score |

## Device test checklist

- [ ] Gradle sync and `:app:assembleDebug` succeed.
- [ ] App launches on API 24+ and adapts to portrait screen sizes.
- [ ] Drag movement stays within the play area.
- [ ] Manual and automatic shots work and disappear outside the screen.
- [ ] Each enemy type has distinct movement and resistance.
- [ ] Collisions consume a projectile once and decrement lives only once per damage event.
- [ ] Power-ups apply and expire correctly.
- [ ] Boss health, phase change, attacks, weak point and reward work.
- [ ] Pause/resume/restart/game-over/victory screens work.
- [ ] Audio settings mute effects/music independently.
- [ ] High scores survive force-close and relaunch.
