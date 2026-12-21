# DeckMentor

Learn to mix on a Pioneer DDJ-SB or use the on-screen decks. Start with six included tracks, hear an example blend, then follow the highlighted controls to make your own transition.

![DeckMentor showing the two practice decks, mixer, lesson steps and music library](docs/studio.png)

## Start on Windows or macOS

The **offline studio** runs in Chrome or Edge. The **[native desktop build](#native-desktop-build)** adds the full Mixxx audio engine and controller mapping. Both are in development. Test your controller and audio outputs before using them at a party.

To download a tested browser build, sign in to GitHub, open a successful [Offline studio run](https://github.com/MrJanHorak/DeckMentor/actions/workflows/offline.yml) and select **DeckMentor-offline** under **Artifacts**. Downloads expire after 14 days. You can also [build the ZIP locally](#build-the-offline-studio-from-github).

If you have **DeckMentor-offline.zip**, extract it first. Follow the [quick start](docs/Quick-start.txt) for a first recorded mix. The nested source ZIP is for development.

If you already have **DeckMentor.html**, open it in your browser and skip to [your first transition](#try-a-first-transition). No installation, account or internet connection is required for playback.

### Try the native Windows x64 build

Sign in to GitHub and open a successful [Windows x64 build](https://github.com/MrJanHorak/DeckMentor/actions/workflows/windows.yml). Under **Artifacts**, choose **DeckMentor-Windows-Setup** for a per-user installer or **DeckMentor-Windows-x64-development** for a portable folder. Downloads expire after seven days. These are unsigned development builds, so Windows may display a security warning.

For the portable build, extract **all** files into a new folder. Launch **mixxx.exe** inside it. Keep the included libraries, controller mappings and skins together. DeckMentor uses the Mixxx executable name and its own settings folder. Start at low volume and follow [Native setup and use](#native-setup-and-use). The browser studio has its own Party mode, practice log and set planner. It does not share its saved metadata with the native app.

### Try the native Apple silicon build

The [macOS 15 ARM64 build](https://github.com/MrJanHorak/DeckMentor/actions/workflows/mac-arm64.yml) passed compilation, coaching tests, signature and architecture checks, and a command-line launch. The executable targets Apple silicon, including M2–M5. Full graphical startup, live audio, and USB hardware still need testing.

1. Sign in to GitHub and open a successful [Apple silicon build](https://github.com/MrJanHorak/DeckMentor/actions/workflows/mac-arm64.yml). Under **Artifacts**, download **DeckMentor-Apple-silicon-DMG** or **DeckMentor-Apple-silicon-development**. Artifacts expire after seven days.
2. For the DMG artifact, extract the GitHub archive, open the disk image and drag **DeckMentor.app** to Applications. For the development artifact, extract its archive and then open **DeckMentor-macOS-arm64.zip**. Move the app to Applications. This development build is ad-hoc signed and has no Apple notarization. Gatekeeper may block it. The offline studio is available if you cannot launch it.
3. Start with low volume and the built-in speakers. Follow [Native setup and use](#native-setup-and-use) to load the practice pair and test the DDJ-SB. Check that cueing the muted deck is audible only in headphones before raising the master volume.

### Try the native Intel Mac build

The [Intel Mac workflow](https://github.com/MrJanHorak/DeckMentor/actions/workflows/mac-x64.yml) passed compilation, coaching tests, architecture and signature checks, and a command-line launch on a macOS 15 Intel runner. Full graphical startup, live audio and controller use remain to be checked.

Download **DeckMentor-Intel-Mac-DMG** from a successful run. Extract the GitHub archive, open the disk image and drag the app to Applications. The build is ad-hoc signed and has no Apple notarization, so Gatekeeper may block it. Start with low volume and follow [Native setup and use](#native-setup-and-use).

### Build the offline studio from GitHub

1. Choose **Code → Download ZIP** on the branch containing this README. Extract the ZIP.
2. Install [Python 3.12 or later](https://www.python.org/downloads/) if needed. Open a terminal in the extracted folder containing this README.
3. Run the command for your computer.

| Computer | Command |
| --- | --- |
| Windows | `py -3 tools/pack.py` |
| macOS | `python3 tools/pack.py` |

Open **dist → DeckMentor.html** in Chrome or Edge. Keep the volume low to start. The file includes the lessons and audio. You can move it to another computer.

## Choose a learning path

Use **Progress** in the native app or **Review → Practice log** in the browser to resume an exercise. Start with the first unfinished lesson or jump directly to a skill. **Next lesson** follows the sequence across Learn and Practice. Earlier completions still count.

| Stage | What to practise | Where |
| --- | --- | --- |
| 1 · Foundations | Count beat one, check your headphone cue and complete a first blend. | Both editions. Native also includes Sound check. |
| 2 · Beat control | Beatmatch manually, swap bass, launch on a phrase and recover a drifting mix. | Both |
| 3 · Set building | Keep headroom, practise loops, vary the energy and record a mini-set. | Both |
| Open format | Switch between 85 and 170 BPM and practise a one-beat cut. | Native stage 6, browser stage 4 |
| Your library | Mark two songs, launch on a phrase and hold a manual blend. | Native stage 4, browser stage 5 |
| EQ and effects | Create space for a lead with filtering, echo and a midrange cut. | Native stage 5, browser stage 6 |
| 7 · Playing a set | Recover a missed phrase and listen to the handover. | Native |

Set a weekly goal of one to seven days in **Progress** or **Review → Practice log**. Finish any exercise to count the day. Three completions on Tuesday still count as one day. The week starts on Monday in local time. The two editions store progress separately.

The stages organise practice. You can revisit them in any order. Completion includes listening checks that you assess yourself.

## Try a first transition

1. Choose **Learn → First smooth blend** and press **Hear a blend**. Hear the incoming hats, then the bass change at four seconds.
2. Move the highlighted crossfader fully left. Press **Play** on A and count four kicks per bar. Keep both VOL sliders up.
3. Turn the orange LOW slider fully left. Press **Sync** on B. Count through bar 8 and press **Play** on B at the start of the next phrase.
4. Fade to centre. Turn A’s LOW down and restore B’s LOW to centre on the next downbeat. Double-click EQ to centre. Move fully right. Pause A.
5. Choose **Reset pair** for another attempt. **Retry** restarts the instructions with the current controls. **Mix** hides the coach. Select **Record** before the next attempt, stop it, then save the recording in **Review** before closing the tab. Select a recorded event to hear its lead-in.

On the browser decks, Cue returns to the beginning, Nudge shifts by 25 ms and the waveform seeks. Four-beat loops use the current track BPM. Space and Enter toggle A and B while the page background has focus. The rotating discs show playback. Use the nudge buttons for timing corrections. The control guide is a schematic of the original SB.

## Review your transitions

1. Press **Record** before the first track starts. Try one blend using Sync and one by ear. Press **Stop** to open Review.
2. Pause both decks and select **Replay** on a blend. Playback starts up to four seconds before the overlap. Listen for the moment the kicks separate or the bass changes hands.
3. Select **Practise** on a timing card to open its drill. If you see **Check tempo**, try the Beatmatch by ear drill. For **Check timing**, match the speeds first, then nudge the incoming track. For **Beats together**, try the Bass swap drill.
4. Use **Save recording** before closing the tab. The audio download does not include the review notes.

The **Recording timeline** under the decks shows sampled master peaks. Mint bands mark detected overlaps. Pause the decks, then click a point in the timeline to play from there or choose a **Blend** button to hear its lead-in. Use the slider for keyboard navigation. Very long recordings use a coarser display. A background tab may miss peaks or transitions. The timeline lasts until you replace the recording or close the page.

![Recording timeline with a highlighted blend, timing score and replay controls](docs/review.png)

Review estimates overlaps from deck playback and master fader settings. It skips overlaps shorter than 0.6 seconds and decks routed only to headphone cue. It samples while the tab is active. A silent passage can still count if both faders are up. Included tracks have verified beat timing. Imported tracks use your manual grid when present. Use the session timeline to revisit other moments, including quick cuts.

### Read your timing score

For a steady blend of at least two seconds, **in time** shows the share of the overlap with tempos within 0.25 BPM and beats less than 0.09 beat apart. At 120 BPM that is about 45 ms. The other two percentages show time spent drifting in tempo or offset in phase. Percentages round independently. Half-time transitions, wide tempo changes and unmarked local tracks are unscored. The measurement uses deck clocks and faders. Listen back to judge phrasing, bass and sound quality.

If a scored overlap contains a continuous stretch of tempo drift or beat offset lasting at least one second, select its timestamp in the score card. You’ll hear the longest such stretch with up to two seconds of lead-in. **Replay** still starts before the whole handover. Pause both decks first.

![Recorded transition with a timestamp for replaying the longest tempo mismatch](docs/issues.png)

Open **Review → Timing trend** for the last eight scored blends and a suggested drill. The average weights each blend equally. For coaching, a pattern in three of the last four scores takes priority. A problem counts when it accounts for at least a quarter of a blend and outweighs the other timing issue. Repeated tempo drift leads to **Beatmatch by ear**. Repeated offset leads to **Recover a mix**. The trend includes Sync-assisted blends and shows how many used Sync. Only percentages and Sync status are stored for the trend in this browser. **Clear trend** removes these numbers and keeps your practice history.

![Timing trend with a recommendation based on a Sync-assisted blend](docs/timing-trend.png)

## Practise beatmatching

Choose **Practice → Beatmatch by ear** with **Full guide** or **Hints only**. Reset the pair and play both decks with Sync off. Read the timing tip under the decks.

1. Use A as your reference. B starts at 118 BPM and falls behind A at 120 BPM. Move B’s tempo slider to the right until the two kicks stop drifting apart.
2. If B sounds early, tap **− Nudge** on B. If it sounds late, tap **+ Nudge**. Each tap changes playback position by 25 milliseconds. Hold alignment for four seconds.
3. Try **Ear training** to hide the timing tip and practise the same correction by listening. **Mix** and **Review** also hide the tip.

The tip compares playback positions against the included beat grids. It cannot hear your room or measure hardware latency. For local files, check the BPM estimate and judge beat alignment by ear.

## Headphones and music

**Headphone practice** uses wired headphones and Split cue. The left ear hears the audience feed, the right ear hears channels selected with PFL. This intentionally routes cue audio to the right channel. Disconnect speakers before enabling it. The recording contains the stereo master only. The native mixer supports physical stereo Main and Headphones pairs.

**Music** accepts formats your browser can decode. **Add music** automatically estimates the tempo of each imported song on your device. Check the estimate before using Sync. Select **½** or **2×** if you count the pulse at half or double speed. Edit the BPM field for a manual correction. Saved set entries retain the corrected tempo.

The estimator analyses up to 60 seconds around the middle of a track. It searches 70–190 BPM and needs at least eight seconds of audio. Quiet, syncopated or changing-tempo music may need manual entry. The estimate does not establish where beat one falls. Sync assumes beat one at the start until you set a manual grid. It changes playback speed and pitch. Included files are 32 bars each, four beats to a bar and a fill every eight bars. For a genre change try Night Bus (85 BPM) into Slipstream (170 BPM). Count two fast beats for each slow beat. Keep Sync off.

### Practise EQ and effects in the browser

Choose **Practice → Space for the lead** and click **Reset pair**. Start A with the crossfader left. Raise the on-screen ECHO halfway to hear a single 250 ms repeat between the kicks at 120 BPM. Return it to zero before the blend. Echo is fixed in time and can raise the level.

Turn B’s FILTER clockwise to cut bass. Sync and start B, centre the crossfader and reduce A’s MID to hear B’s melody. Cut A’s LOW, centre B’s FILTER, then fade right and restore A’s EQ. Turning FILTER left softens the highs. Double-click a slider for neutral. The browser reads the original SB filter knobs directly. Echo uses the screen only.

![Space for the lead drill with B filtered and A’s midrange highlighted](docs/lead.png)

### Correct a local beat grid

1. Load your track, check the BPM and pause it on both decks. Seek near a clear first beat of a bar.
2. Open **Beat grid · 2 s zoom** under the pads. Try **Find beat 1** to preview a recurring accent in the first minute. It needs a BPM and at least four clear bars. A snare can be louder than a kick, so listen before saving. If the suggestion is unclear, select the beat yourself. Click the start of the kick in the waveform to move it to the white centre line. Press **Set beat 1**.
3. Use **−10 ms** or **+10 ms** to shift the grid. Gold lines mark the start of each bar and green lines show the other beats. Jump forward several bars. If the grid drifts, correct the BPM in the library.
4. Check the mix by ear. The grid assumes a steady 4/4 beat. It can drift on live drums or songs that change speed. **Clear grid** removes the anchor and stops timing scores for this track.

![Zoomed local waveform with an editable downbeat marker](docs/grid.png)

The studio saves the marker and tempo in browser storage using the file name, size and modification time. Reselect the same file after reopening. Both decks share the marker. Editing it releases Sync and turns off active loops on that track. Hot cues and saved loops keep their original positions. Practice-track grading still uses the included practice audio.

### Read the phrase map

Under each waveform, the blocks represent eight bars of 4/4 at the track BPM. The current block lights up and a counter shows the beats until the next one. Click a block on a paused deck to cue its start. Imported tracks need a manual beat marker first. For best results, set beat 1 on the first downbeat of a musical phrase.

The bar heights show relative signal energy within the track. A **Louder** or **Quieter** label marks a change of at least 3 dB in sampled RMS level from the preceding block. A partial block at the end may be shorter. These boundaries come from the grid. Check the actual musical sections by ear, especially with changing tempos or unusual phrase lengths.

### Mix your own pair

Choose **Practice → Mix your own pair**. Load two different local songs with steady tempos. Choose an incoming track that can match A within the ±8% slider range. Mark each grid with both decks paused. Leave Sync and loops off.

Select each first block, keep the fader left and play A. Match B to within 0.25 BPM. Start B on the next eight-bar boundary, centre the fader and stay aligned for four seconds. Fade to B and judge the result by ear. If you miss the launch, pause B, select its first block and try the next boundary. Restart A if you run out of music. The coach uses your own markers, so an inaccurate grid can produce misleading feedback.

### Check the key before blending

**Add music** also estimates major or minor key locally. A green key in the library is an estimate. If the field reads **Key**, the analysis may be pending or uncertain. Use the menu to correct it or select **Key** to clear it. Sharps represent equivalent flats, so choose C# for D♭. Add the track to **My set** to remember your choice.

In **My set**, look for matching keys, relative pairs (Am and C) or neighbours on the circle of fifths (Am and Dm). Try overlapping the melodies, then try just the drums. These suggestions use the original recordings. Changing the tempo in this studio also changes pitch. Check in headphones before mixing.

## Save cues and loops

Find the first kick in a track and press **1 · + Save**. Seek ahead and press pad 1 again to jump back. Playback continues if the track was running. To save a loop, turn on **4 loop** and press an empty pad. Recall it to repeat four beats from the saved start at the current BPM. Press **4 loop** again to exit. Shift-click a pad to clear it.

Each track has four slots shared across decks. The browser saves positions locally where storage is available. Reopen the same file with **Add music** to restore them. Renaming or modifying a file may break the match. Keep the HTML in the same location and use the same browser profile.

## Plan a party set

Use **+ Set** to queue songs. Open **My set** to reorder them with the arrows, change energy from 1 to 5, and load either deck. The bars show the sequence of energy ratings. The browser stores the order, energy, BPM and file identifiers locally when storage is available. After reopening the same page, use **Add music** to reselect your files. Matching uses the filename, size and last modification time. Remove stale entries if you have edited the audio. The audio itself stays on your device.

![Four-song set with energy ratings and suggestions for an EQ blend, a cut and a double-time transition](docs/set.png)

**Rehearsing transitions** · Each pair in My set gets a suggestion based on the original tempos. Try a blend when the incoming speed needs at most 6% adjustment, count a shared pulse for tempos close to a 2:1 ratio, or rehearse a clean cut for a larger jump. The planner flags big energy shifts and harmonic relationships where known. Reordering and editing a rating update the tips without changing playback. Use your ears to check the actual phrase, pitch and vocal overlap.

## Practise open-format transitions

On desktop, select **Practice → Double-time handoff** or **Pop to electronic cut**. Pause both decks and choose **Load pair** to load the tracks for that drill. Leave Sync and loops off and start at the tracks’ original speeds. The coach checks the selected pair and the launch at an eight-bar boundary. The cut exercise checks that the crossfader reaches B within one incoming beat. Use headphones and confirm the result by listening.

![Native double-time lesson with Night Bus and Slipstream loaded](docs/native-open-format.png)



In the browser choose **Practice**, select one of these drills and press **Load drill pair** with both decks paused. That button resets the mixer, loads the two practice songs and starts with the crossfader on A. Leave Sync and loops off. Start A and count eight bars.

| Drill | Transition | What to listen for |
| --- | --- | --- |
| Double-time handoff | Night Bus (85 BPM) → Slipstream (170 BPM) | Start B on the next beat one. Centre the fader. Listen for two fast beats per slow beat before fading right. |
| Half-time bass swap | Slipstream (170 BPM) → Night Bus (85 BPM) | Cut B’s bass before launching. Hold a shared pulse for four slow beats with the fader centred, then swap the basslines and finish on B. |
| Pop to electronic cut | Soft Focus (104 BPM) → Voltage (128 BPM) | Start B on the next beat one. Move fully right within one incoming beat so the different tempos barely overlap. |

For **Half-time bass swap**, listen for each slow kick landing with a fast beat. The counter resets if you lose alignment, raise B’s LOW too soon or leave the centre. Nudge B and listen again. The drill uses the included tracks and checks timing against the faster beat. A shared pulse in a recording links back to this drill.

The coach checks that B starts from the beginning with the fader left, within a quarter beat of an eight-bar boundary on A. If you miss, press **Cue** on B, return the fader left and wait for the next phrase. Use **Load drill pair** to start over. Finish with the listening check to log the exercise.

## Play a set in Party mode

Use **+ Set** in the music library, then open **Party**. Pick a track from the queue, load it on a paused deck and press Play when ready. **Next** advances the selection only. You decide when to load, start and blend each track. If you reopen a set, use **Add music** to reselect any missing files.

### Choose the next song

With just one deck playing, open **Suggest a transition**. Choose **Hold**, **Build** or **Ease off** to target the current energy rating or one step above or below. The coach uses the playing deck’s live BPM, the original keys when available and your energy ratings. It favours small pitch changes and recognises half-time and double-time options. Check the suggestion in headphones, especially after changing pitch.

The coach considers all available songs in **My set** with a BPM, including earlier entries. It skips the playing track and missing files. The first entry wins a tie. **Select** highlights the suggestion without loading a deck, reordering the set or starting playback.

![Party mode suggesting Velvet Line to ease down from energy four to three](docs/suggestion.png)

![Party view showing 18 seconds left on A and Velvet Line queued on B](docs/party.png)

The clocks account for tempo changes. An underline warns when a playing deck has 20 seconds or less remaining. An active loop shows **Loop** until you exit it. Playing decks cannot be reloaded. The lesson controls and Reset pair are hidden while this view is open.

### Before the first song

Open **Party → Sound check**. The browser reports its audio state, the current control method and missing set entries. If it shows **Screen** when you expect a controller, use **Connect DDJ-SB**. Check the output yourself at low volume. A running browser audio engine cannot tell whether the audience can hear the intended speakers.

![Browser sound check with three listening and preparation checks confirmed](docs/sound-check.png)

For a wired headphone rehearsal, enable **Split cue**, move the fader fully to A and press PFL B. Play both tracks. Listen for A in your left ear and B in your right. Turn Split cue off and check the stereo master again before connecting speakers. For separate stereo cue and master outputs use the native app.

The checklist is local to the current tab. Changes to the route, controller or set can clear the corresponding check. **Reset checklist** clears confirmations without changing playback.

## Connect the original DDJ-SB

Close Serato and other MIDI apps. Connect the original DDJ-SB by USB, click Connect DDJ-SB and allow MIDI if your browser offers it. The browser has an experimental subset of the Mixxx mapping for play, cue, sync, headphone cue, tempo, jog rim, EQ, filter, channel levels and crossfader. It reads the coarse controller values. No LED output, scratch surface, secondary layers or sampler in this edition. In Hot Cue mode the first four pads save or recall cues and loops. Shift + pad clears a slot. Use on-screen controls if permission is unavailable. USB MIDI and audio output are separate.

### Check a controller before mixing

1. Open **Control guide** and enable **Test controls without changing the mix**. Click **Check USB MIDI** and grant access if prompted.
2. Follow the 13 prompts. Sweep the crossfader to both ends, then centre it. On A and then B, check Tempo, Filter, LOW and the channel fader, then press Play and headphone cue. The display shows the incoming MIDI number and range. Any mapped control can light up, but only the requested control advances the check.
3. If a sweep stalls, check whether the range reached 4 or below and 123 or above. Return to 61–67 for centre, or to the bottom for a channel fader. **Restart check** clears the results. Disconnecting the tested input resets the check. These measurements only test incoming messages. They do not recalibrate the hardware or verify sound, LEDs or physical headphone routing.
4. Restore the physical knobs and faders to match the screen before closing the guide. Closing it restores live MIDI control. This test only isolates MIDI in DeckMentor. Physical output volume knobs can still affect your speakers or headphones.

![Simulated DDJ-SB input after all 13 checks with B headphone cue highlighted](docs/controller.png)

Under **Review → Practice log**, open any of the 16 exercises to try it again. Look for **Try next** to find the first unfinished exercise. The log saves completion counts and the most recent date in this browser when storage is available. Older checkmarks have no date or count. Local tracks and session history stay in memory and are cleared when you close the tab. Recordings use the browser’s MediaRecorder codec. Long sessions and large decoded tracks use additional memory.

## Native desktop build

The source includes a reproducible overlay for Mixxx. Python 3.12+ downloads the pinned archive and verifies its hash. The first build needs network access. Extract the source zip first. Avoid editing generated files inside vendor. The executable and stock resources retain upstream Mixxx filenames. Use a separate build directory and keep the resulting app separate from an installed copy of Mixxx.

    python tools/prepare.py

Install CMake, a C++20 compiler, Qt 6 with SQLite and the Mixxx build dependencies for your platform. The following commands run from the DeckMentor root. These are build instructions, not signed installers.

* **Windows x64** · Use a Visual Studio 2022 x64 Native Tools command prompt with CMake and Ninja. Run `call vendor\mixxx-2.5.7\tools\windows_buildenv.bat setup` to prepare the upstream dependencies, then `python tools/build.py -G Ninja` in the same prompt. Run the built mixxx.exe with the resource path below.
* **Apple silicon (M1 and newer, including M2–M5)** · Use an ARM64 Python 3.12+, Xcode with the macOS SDK, CMake 3.31 and Ninja. Run `python3 tools/macos_arm64.py`. The helper verifies the 1.28 GB Mixxx dependency download, builds for ARM64 in a separate directory, runs the coaching tests and checks the installed bundle architecture, ad-hoc signature, controller mapping and version command. Some build tools in the upstream cross-build SDK may require Rosetta. The target app is ARM64. The local developer archive at `dist/DeckMentor-macOS-arm64.zip` has no Developer ID signature or notarization. This is an experimental build path. No specific Mac or controller combination has been hardware-tested.
* **macOS Intel** · Use native x86_64 Python 3.12+, Xcode with the macOS SDK, CMake 3.31 and Ninja. Run `python3 tools/macos_x64.py`. It verifies the pinned Mixxx x64 dependency bundle, builds and runs the coaching tests, and checks the installed app architecture, ad-hoc signature, mapping and version command. The development ZIP is `dist/DeckMentor-macOS-x64.zip` and is not notarized.
* **Linux** · See vendor/mixxx-2.5.7/tools/debian_buildenv.sh for dependencies. Run `python3 tools/build.py -G Ninja`.

Set CMAKE_BUILD_PARALLEL_LEVEL to limit concurrent compiler jobs. For development, launch the mixxx executable from the project root with `--resource-path vendor/mixxx-2.5.7/res/`. For a bundle use the executable inside Contents/MacOS. The regular Qt Widgets UI hosts the mentor. Use the default legacy UI, not a QML build. The overlay keeps Mixxx’s original library, deck, track analysis, effects, recording, shortcuts and controller manager. Engine Prime export and the optional external KeyFinder backend are disabled in the build helper.

### Native setup and use

![Native coaching panel with Glass Arcade and Velvet Line loaded](docs/native.png)

1. Select **Setup**. Enable the Pioneer DDJ-SB mapping in Controllers, keeping the deck layers on A and B. For mouse-only practice select your computer’s stereo output. In Sound Hardware assign separate Main and Headphones stereo pairs if the driver exposes them. Test both at low volume. If channels are missing check the operating system’s audio device configuration and compatible Pioneer drivers. Use wired audio and increase the buffer if you hear dropouts.
2. Choose **Load pair** with both decks stopped. Allow analysis to finish, set both channel faders up, centre EQ and check the crossfader assignments. Follow the coach. PFL means headphone cue. The physical master and headphone volume controls require a listening check.
3. Choose **Mix** to hide the panel and **F9** to restore it. The native Ear training option masks the panel readout. Use a waveform-free Mixxx layout to avoid seeing the main waveforms. **Set planner** accepts local files, practice tracks or the current A track. Drag to reorder, double-click to rate energy and select a practice target for a tempo comparison. Native Serato library browsing uses Mixxx’s supported reader. Keep automatic tag writing disabled, avoid explicit metadata export and back up your library first. No smart-crate conversion or Serato write-back is provided by DeckMentor.
4. Select a recording folder under Preferences. Review displays the latest 300 events, including starts, crossfader endpoints, bass cuts and peaks. Stop recording, pause A, choose a recorded event and select **Cue replay on A**. Then press Play. Timing is approximate, especially at recording splits. Start a new recording for each practice attempt.
5. The native profile defaults to ~/.deckmentor/ with a separate Mixxx library, a Practice folder and mentor.sqlite for local achievements, playlist and timeline. The coach observes control values on the UI thread every 60 ms. It can miss shorter events. Timing scores use the bundled practice files or personal tracks with analysed grids and saved markers. Headroom checks are meter-based and do not assess sound quality. Listening and song selection are self-assessed.

### Mix two personal tracks on desktop

1. Choose **Practice → Mix your own pair**. Use **Set planner** to load two different local songs with steady tempos within about 8% of each other. Wait for Mixxx to analyse the beats.
2. In **Mix**, pause on the first kick of an eight-bar phrase. Return with **F9** and press **Mark 1** on that deck. Repeat on the other deck. The coach saves the nearest grid beat by file path in the local profile. Mark again to replace it. This leaves the music file unchanged.
3. While paused, press **Check +8** to jump eight bars ahead. Listen for the kick against the grid in Mix. **Go to 1** returns to the saved marker. Check +8 is unavailable when fewer than eight bars of grid remain.
4. If the grid is off, pause the track and choose **Edit A grid** or **Edit B grid** in the Guide. Align the closest beat to the playhead, move the grid earlier or later, or make small BPM adjustments. **Undo last grid adjustment** uses Mixxx’s undo history. Re-mark beat one and check later beats again. These controls edit Mixxx’s actual beat grid. Mixxx stores changes in its library and may write metadata to the music file if tag export is enabled. Back up your music and check your Mixxx metadata settings first.
5. Turn off Sync and loops. Click **Go to 1** on each paused deck and move the fader left. Play A and adjust B’s pitch to within 0.25 BPM. Keep the Guide open for the launch.
6. Start B when A rolls from bar 8 to bar 1. If you miss, pause B and press **Go to 1** on B before the next boundary. Centre the fader and hold the beats together for four seconds. Fade right and check the result by ear.

![Native beat-grid editor](docs/native-grid-editor.png)

The bars follow the analysed grid. They count groups of 32 beats from your marker and cannot identify a verse or chorus. Active Play, PFL, Sync and LOW buttons reflect Mixxx control values from the screen or controller.

![Native Guide showing live controls and the two phrase counters](docs/native-live.png)

### Check the DDJ-SB on desktop

Open **USB** in the Guide. Pause both decks and stop recording, then enable **Isolate DDJ-SB input**. Follow the 13 prompts to check the crossfader, tempo, filter, LOW and channel faders, Play and headphone cue on both decks. The check resets if the controller disconnects. Restore the controls to their screen positions before leaving the tab. Test audio routing and LEDs separately.

![Native DDJ-SB USB input check](docs/native-usb.png)

### Practise EQ and effects on desktop

Choose **Practice → Make space for the lead** to rehearse a midrange and bass handover. Choose **Filter and echo control** to explore a four-beat loop and effects. Use Mix or the DDJ-SB for controls not shown in the Guide. The listening checks are self-assessed. Effects routing depends on your Mixxx setup.

![Native Guide showing the eight-bar grid check](docs/native-grid-check.png)

### Review a desktop practice blend

Load the included pair with the standard A/B fader assignments. Play both with channel faders up, crossfader near centre and both channels unmuted for at least two seconds. Finish the overlap by fading fully to one side or pausing a deck. Choose **Review** to see the latest score and launch its suggested drill.

![Native timing review with a Sync-assisted blend and a suggested manual beatmatching drill](docs/native-score.png)

Native scoring uses the [timing thresholds](#read-your-timing-score) above on verified practice tracks and personal tracks whose analysed grids have a saved beat-one marker. It estimates overlap from playback and mixer controls. Keep the default crossfader routing, since custom curves or routing can change what you hear. It skips wide tempo gaps, brief cuts, loops and unmarked personal music. Personal scores are labelled “Marked personal grid”. Your marker confirms a starting beat, so check later beats by ear and correct the Mixxx grid if it drifts. It records Sync use and stores the latest result and timeline events in the native profile. Open **Compare recent transitions** to see up to 12 newly scored blends with drift, offset, Sync use and grid source. Select an entry and choose **Cue selected recording on A** if the recording is available. Scores recorded before this comparison feature remain in the original Timeline summary.

![Comparison of recent native transitions](docs/native-attempts.png)

Recording is optional. With recording enabled, the timeline marks the longest continuous tempo drift or beat offset lasting at least one second. Stop recording, pause A, select that marker and use **Cue replay on A** to listen from five seconds before it. Three similar issues among the last four scored blends take priority in the drill suggestion.

### Use the native Party and Progress tabs

In **Set planner**, add Glass Arcade and Velvet Line. Switch to **Party** and load the first track on A. Press **Next** and load the second on B. The two tabs share the same selection and playlist. Next moves the selection without starting playback. The coach disables loading on playing decks. Use **Mix** or your controller to start each track.

![Native Party panel with two active playback clocks, a shared set and live tempo comparison](docs/native-party.png)

With one deck playing, choose Hold, Build or Ease off and press **Suggest track**. The coach selects an available song using live tempo, original key and energy. Local songs need to have been loaded once during the session for their analysed tempo and key to be available.

The countdown accounts for tempo changes. Yellow text and an exclamation mark warn at 20 seconds remaining. An active loop replaces the time with **Loop**. The coach compares the selected track with deck A, or uses B when only B is playing. With both decks playing, selecting A compares it against B. Once the target is loaded the coach uses the live tempo gap.

Missing files are labelled **Missing** when you open Set planner or Party. To reconnect several missing files in one folder, choose **Find missing in folder**. Review the preview before confirming. Matching uses filenames only, searches the selected folder without subfolders and skips ambiguous names. It does not check audio contents.

If a set file has moved, select its entry in **Set planner** and choose **Relink selected file**. Choose the file at its new location. Its position and energy rating stay in the set. The music file is not changed. Load it and check its analysis and beat-one marker, which is stored by file path.

Local songs need to be loaded onto a deck in the current session for the coach to see Mixxx's available BPM and key. Let analysis finish first. Key advice uses original track keys. Check by ear when using pitch adjustments.

In **Progress**, the suggested exercise starts with your first unfinished foundation. Once those are complete, three similar timing problems in recent scored blends suggest the matching correction drill. Otherwise it suggests the first unfinished exercise. Select **Start** to open it, or choose any lesson or drill and select **Practise selected**. The list shows completion counts and the most recent local date from the native profile. **Try next** marks the first unfinished exercise. The desktop includes a Sound check lesson and a phrase-recovery exercise.

![Native Progress panel after one completed transition](docs/native-progress.png)

## Preparing a release

[Release preparation](docs/RELEASING.md) explains how to stage versioned build artifacts, checksums and the matching source archive. Signing, notarization and publication are separate steps.

## Development and checks

- `python tools/pack.py` produces dist/DeckMentor.html, dist/DeckMentor-source.zip and dist/DeckMentor-offline.zip using the standard library. Run `python tests/package.py` to verify the portable bundle. The source archive includes the overlay, lessons, music, tests, build scripts and license. The upstream source archive is fetched separately.
- `python tools/music.py` with NumPy regenerates the original practice arrangements. Existing native practice files must match the packaged files for grading. Move older modified files somewhere safe before launching a new build.
- `python tests/content.py` validates resources, duration, phrase starts and lesson rules. `build/mentor-test` runs native simulated deck tests. `python tests/web.py` uses Playwright and Chromium with an intercepted local response to exercise the standalone build. Browser tests use synthetic MIDI input and render test tones to check the filter response and echo delay. Run `node tests/transitions.js`, `node tests/downbeat.js`, `node tests/phrases.js`, `node tests/harmony.js`, `node tests/tempo.js`, `node tests/timing.js` and `node tests/review.js` for the coaching rules.
- Before release, test Windows 11 and macOS on actual original SB hardware. Verify LEDs, pad modes, jog, cue isolation, USB reconnect, Filter Fade, latency, 60-minute recording, replay offsets, disabled controller and profile isolation. Confirm personal music and Serato metadata remain untouched. Conduct the planned five beginner and two experienced DJ sessions and measure unaided first transitions within 15 minutes. Signing, notarization and publication are outstanding.

## License

DeckMentor code, lessons and original synthesized practice tracks are distributed under GPL-2.0-or-later. Mixxx and the original Pioneer DDJ-SB mapping are copyright the Mixxx development team and contributors, GPL-2.0-or-later. The repository’s original MIT notice is preserved in [LICENSE](LICENSE). The GPL terms for this import and the Mixxx notices are in [LICENSE-Mixxx](LICENSE-Mixxx). See the pinned [Mixxx source](https://github.com/mixxxdj/mixxx/tree/2.5.7) for notices. Distribute corresponding source with builds. DeckMentor is independent of Pioneer DJ and Serato.

## Integration test notes

The Linux Qt test uses a second executable built by linking tests/startup.cpp alongside the native objects. For a local test build only, add `target_sources(mixxx PRIVATE "${DM_ROOT}/tests/startup.cpp")` just after the overlay's Qt6::Sql link line in the generated vendor CMakeLists.txt. Use a separate build folder. Set QT_QPA_PLATFORM=offscreen and DM_SMOKE_DIR to a fresh temporary directory. Run in English with --safe-mode, --settings-path pointing to that directory and the absolute resource directory. The standalone compile also needs Qt Widgets, QML and XML headers. Set a 60-second external timeout. The test dismisses the first-launch prompts, loads the practice pair, exercises the nine on-screen steps, saves native-preview.png and exits. Check the temporary profile's mixxx.log for “DeckMentor transition complete” and the progress table in mentor.sqlite. Keep this test object out of distribution builds.

The Linux integration check loaded the practice pair, completed a nine-step blend, checked the timing score and drill button, advanced from Learn to Practice, verified both Party load guards, advanced the shared queue, checked live tempo and harmonic advice, checked the active controls, changed the weekly goal and reopened a drill from Progress. It also analysed two local copies of the same WAV, saved their beat markers, checked the eight-bar jump and reached the launch step with matching tempos. A separate interactive Linux desktop check relinked a copied file and verified the saved path and energy. Missed launches and phase drift are covered by simulated deck tests. It passed with no USB devices and a software audio clock. The headless session logged platform and GLib warnings and a Mixxx scanner database warning during shutdown. No physical audio or real MIDI hardware was tested. The [Windows x64 build](https://github.com/MrJanHorak/DeckMentor/actions/workflows/windows.yml) passed coaching tests, checks for the DDJ-SB mapping and Qt plugins, and an installed version command on Windows Server 2022. Full Windows GUI and audio tests remain outstanding. The Intel Mac and Apple silicon builds passed the checks described above. Full Mac GUI and audio checks remain outstanding.
