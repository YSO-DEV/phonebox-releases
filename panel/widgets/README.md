# Widgets

Every widget is drawn by a file in this folder. Find the widget below, open its file, and look for `W.<type>`.

- The list of widgets and their settings (name, size, options) is `agent/PhoneBox.Agent/widgets.json`.
- Shared helpers are in `helpers.js`; the panel core, data and `PANEL_BUILD` are in `../main.js`; styles are in `../style.css`.
- After changing anything here the phone app must be rebuilt (the panel is bundled in the APK); the settings page previews use the agent.
- This index is generated: `python3 tools/widget-index.py`.

## Web & data

| Widget | Type | File |
|---|---|---|
| Stocks | `stocks` | `web.js` |
| Stock forum | `guba` | `web.js` |
| Custom HTML | `html` | `pc.js` |
| Home Assistant | `ha` | `pc.js` |
| Home Assistant dashboard | `hadash` | `pc.js` |
| Pushed value | `push` | `basic.js` |
| MQTT | `mqtt` | `basic.js` |
| Notifications | `inbox` | `basic.js` |
| News feeds | `feeds` | `web.js` |
| Hacker News | `hackernews` | `web.js` |
| Exchange rates | `exchange` | `web.js` |
| Crypto prices | `crypto` | `web.js` |
| Image | `image` | `web.js` |
| Camera | `camera` | `camera.js` |
| Data card (build your own) | `datacard` | `datacard.js` |

## Time

| Widget | Type | File |
|---|---|---|
| Clock | `clock` | `basic.js` |
| Analog clock | `analog` | `time.js` |
| World clocks | `worldclock` | `basic.js` |
| Calendar | `calendar` | `basic.js` |
| Time progress | `progress` | `time.js` |
| Countdown | `countdown` | `basic.js` |
| Pomodoro | `pomodoro` | `basic.js` |
| Focus history | `focushistory` | `basic.js` |
| Quick timer | `timer` | `time.js` |
| Water intake | `water-intake` | `time.js` |
| Stopwatch | `stopwatch` | `time.js` |
| Word clock | `wordclock` | `time.js` |
| Next up | `nextup` | `pc.js` |
| Prayer times | `prayer-times` | `prayer-times.js` |

## Personal

| Widget | Type | File |
|---|---|---|
| Agenda | `agenda` | `pc.js` |
| Note | `note` | `basic.js` |
| To-do list | `todo` | `time.js` |
| Checklist | `checklist` | `time.js` |
| Counter | `counter` | `time.js` |
| Breathe | `breathe` | `time.js` |
| Quote | `quote` | `time.js` |
| Title | `label` | `basic.js` |
| Phone battery | `battery` | `pc.js` |
| Computers | `pcswitch` | `pc.js` |
| Photo frame | `photos` | `photos.js` |
| Habit tracker | `habits` | `habits.js` |
| Calculator | `calculator` | `calculator.js` |
| Dice and coin | `dice` | `dice.js` |
| Unit converter | `converter` | `converter.js` |
| Eye break | `eyebreak` | `eyebreak.js` |
| Random picker | `picker` | `picker.js` |

## Weather & sky

| Widget | Type | File |
|---|---|---|
| Weather | `weather` | `basic.js` |
| Forecast | `forecast` | `basic.js` |
| Sun & moon | `sun` | `sky.js` |
| Air quality | `air` | `sky.js` |
| Moon | `moon` | `sky.js` |

## Computer

| Widget | Type | File |
|---|---|---|
| Metric tile | `stat` | `basic.js` |
| Gauge | `gauge` | `basic.js` |
| Chart | `chart` | `basic.js` |
| Memory & disks | `meters` | `basic.js` |
| GPU details | `gpu` | `pc.js` |
| Top processes | `topprocs` | `pc.js` |
| Processes | `processes` | `basic.js` |
| Now playing | `media` | `basic.js` |
| Synced lyrics | `lyrics` | `lyrics.js` |
| Volume | `volume` | `pc.js` |
| Spectrum bars | `spectrum` | `spectrum.js` |
| Shortcut grid | `shortcuts` | `basic.js` |
| Big button | `button` | `basic.js` |
| Trackpad | `trackpad` | `controls.js` |
| Docker | `docker` | `pc.js` |
| Discord | `discord` | `pc.js` |
| Discord current channel | `discord-bar` | `pc.js` |
| Steam friends | `steam` | `pc.js` |
| Steam friend activity | `steam-activity` | `pc.js` |
| Game library | `steam-library` | `steam-library.js` |
| All apps | `apps` | `pc.js` |
| OBS Studio | `obs` | `pc.js` |
| App console | `app-console` | `console.js` |
| Dictation | `dictate` | `dictate.js` |
| Command | `command` | `basic.js` |
| Gamepad | `gamepad` | `gamepad.js` |
| Device batteries | `batteries` | `pc.js` |
| On air | `onair` | `pc.js` |
| Rules | `rules` | `pc.js` |
| Battery care | `chargecare` | `pc.js` |
| Network speed | `netspeed` | `netspeed.js` |
| System info | `sysinfo` | `sysinfo.js` |

## AI & code

| Widget | Type | File |
|---|---|---|
| AI quotas | `quotas` | `basic.js` |
| CodexBar | `codexbar` | `basic.js` |
| llama-swap | `llama-swap` | `basic.js` |
| API monitor | `api-monitor` | `api-monitor.js` |
| AI chat | `ai-chat` | `ai-chat.js` |
| Quota ring | `quotaring` | `pc.js` |
| AI sessions | `sessions` | `basic.js` |
| GitHub | `github` | `basic.js` |

## Layout

| Widget | Type | File |
|---|---|---|
| Smart Stack | `stack` | `stack.js` |
| Page buttons | `pagebuttons` | `basic.js` |

## Control Deck

| Widget | Type | File |
|---|---|---|
| Application mixer | `audio-mixer` | `controls.js (registered in a loop)` |
| Application volume | `app-volume` | `controls.js (registered in a loop)` |
| Device volume | `device-volume` | `controls.js (registered in a loop)` |
| Channel balance | `audio-balance` | `controls.js (registered in a loop)` |
| Audio levels | `audio-meter` | `controls.js (registered in a loop)` |
| Emergency mute | `panic-mute` | `controls.js (registered in a loop)` |
| Mics off, camera off | `mics-camera-off` | `controls.js (registered in a loop)` |
| Microphone | `microphone` | `controls.js (registered in a loop)` |
| Microphone selection | `audio-inputs` | `controls.js (registered in a loop)` |
| Output selection | `audio-outputs` | `controls.js (registered in a loop)` |
| Push to talk | `push-to-talk` | `controls.js (registered in a loop)` |
| Audio profiles | `audio-profiles` | `controls.js (registered in a loop)` |
| Audio ducking | `audio-ducking` | `controls.js (registered in a loop)` |
| Media sources | `media-sources` | `controls.js (registered in a loop)` |
| Media remote | `media-remote` | `controls.js (registered in a loop)` |
| Playback position | `media-seek` | `controls.js (registered in a loop)` |
| Shuffle and repeat | `media-modes` | `controls.js (registered in a loop)` |
| Music sleep timer | `media-sleep` | `controls.js (registered in a loop)` |
| Display brightness | `brightness` | `controls.js (registered in a loop)` |
| Power plans | `power-plans` | `controls.js (registered in a loop)` |
| Virtual desktops | `desktops` | `controls.js (registered in a loop)` |
| Lock and displays | `system-keys` | `controls.js (registered in a loop)` |
| Power controls | `power-controls` | `controls.js (registered in a loop)` |
| Listen to PC audio | `pc-listen` | `controls.js (registered in a loop)` |
| Application dock | `app-dock` | `controls.js (registered in a loop)` |
| Keyboard shortcuts | `hotkeys` | `controls.js (registered in a loop)` |
| Macro pad | `macro-pad` | `controls.js (registered in a loop)` |
| Window layouts | `window-layouts` | `controls.js (registered in a loop)` |
| Project launcher | `project-launcher` | `controls.js (registered in a loop)` |
| Text snippets | `snippets` | `controls.js (registered in a loop)` |
| Presentation remote | `presentation` | `controls.js (registered in a loop)` |
| Display profiles | `display-profiles` | `controls.js (registered in a loop)` |
| Focus profiles | `focus-profile` | `controls.js (registered in a loop)` |
| Meeting controls | `meeting-controls` | `controls.js (registered in a loop)` |
| Discord controls | `discord-controls` | `controls.js (registered in a loop)` |
| Meeting profiles | `meeting-profile` | `controls.js (registered in a loop)` |
| Build and test | `task-runner` | `controls.js (registered in a loop)` |
| Development servers | `dev-servers` | `controls.js (registered in a loop)` |
| Computer services | `services` | `controls.js (registered in a loop)` |
| GitHub workflows | `workflow-runner` | `controls.js (registered in a loop)` |
| Script pad | `script-pad` | `controls.js (registered in a loop)` |
| Soundboard | `soundboard` | `controls.js (registered in a loop)` |
| Internet radio | `radio` | `ai-chat.js (registered in a loop)` |
| Playlists | `playlists` | `controls.js (registered in a loop)` |
| Application routing | `audio-routing` | `controls.js (registered in a loop)` |
| External mixer | `external-mixer` | `controls.js (registered in a loop)` |
| MIDI pad | `midi-pad` | `controls.js (registered in a loop)` |
| OSC pad | `osc-pad` | `controls.js (registered in a loop)` |
| Meeting status | `meeting-status` | `controls.js` |
| OBS mixer | `obs-mixer` | `controls.js (registered in a loop)` |
| OBS scenes | `obs-scenes` | `controls.js (registered in a loop)` |
| OBS sources | `obs-sources` | `controls.js (registered in a loop)` |
| OBS recording and stream | `obs-recording` | `controls.js (registered in a loop)` |
| OBS replay buffer | `obs-replay` | `controls.js (registered in a loop)` |
| OBS transition | `obs-transition` | `controls.js (registered in a loop)` |
| OBS virtual camera | `obs-camera` | `controls.js (registered in a loop)` |
| Spotify queue | `media-queue` | `controls.js (registered in a loop)` |
| Plex queue | `plex-queue` | `controls.js (registered in a loop)` |
| Plex playlists | `plex-playlists` | `controls.js (registered in a loop)` |
| Spotify favorites | `media-favorites` | `controls.js (registered in a loop)` |
| Meeting timer | `meeting-timer` | `controls.js` |
