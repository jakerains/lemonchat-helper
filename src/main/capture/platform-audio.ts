/**
 * Platform-Specific Audio Capture Helpers
 * 
 * Provides OS-specific guidance and utilities for audio capture.
 */

export interface AudioSetupGuide {
  platform: 'darwin' | 'win32' | 'linux';
  microphoneSetup: string;
  systemAudioSetup: string;
  installInstructions: string;
  verificationSteps: string[];
}

export function getAudioSetupGuide(): AudioSetupGuide {
  const platform = process.platform as 'darwin' | 'win32' | 'linux';

  switch (platform) {
    case 'darwin':
      return {
        platform,
        microphoneSetup: 'Select your microphone from the dropdown menu.',
        systemAudioSetup: 'Install BlackHole 2ch virtual audio device for system audio capture.',
        installInstructions: `
# macOS System Audio Setup

1. Install BlackHole 2ch:
   - Download from: https://existential.audio/blackhole/
   - Or install via Homebrew: brew install blackhole-2ch
   
2. Create Multi-Output Device (for hearing audio while capturing):
   - Open Audio MIDI Setup (Applications > Utilities)
   - Click '+' > 'Create Multi-Output Device'
   - Check both 'Built-in Output' and 'BlackHole 2ch'
   - Set as your system output device
   
3. Grant microphone permission:
   - System Preferences > Security & Privacy > Microphone
   - Enable for LemonChat Capture Helper
`,
        verificationSteps: [
          'Open Audio MIDI Setup and verify BlackHole 2ch is listed',
          'Play audio and check it appears in both speakers and BlackHole',
          'Test microphone by speaking and watching the VU meter',
        ],
      };

    case 'win32':
      return {
        platform,
        microphoneSetup: 'Select your microphone from the dropdown menu.',
        systemAudioSetup: 'Enable "Stereo Mix" or install VB-Audio Virtual Cable.',
        installInstructions: `
# Windows System Audio Setup

## Option 1: Stereo Mix (Built-in)
1. Right-click speaker icon in taskbar > 'Sounds'
2. Go to 'Recording' tab
3. Right-click empty space > 'Show Disabled Devices'
4. Right-click 'Stereo Mix' > 'Enable'
5. Right-click 'Stereo Mix' > 'Set as Default Device'

## Option 2: VB-Audio Virtual Cable (Better quality)
1. Download from: https://vb-audio.com/Cable/
2. Run installer as Administrator
3. Restart computer
4. Set 'CABLE Input' as default playback device
5. Use 'CABLE Output' in LemonChat Capture Helper

Note: With VB-Cable, you won't hear audio unless you use
     'Listen to this device' or audio routing software.
`,
        verificationSteps: [
          'Open Sound settings and verify recording device is enabled',
          'Play audio and check levels in Recording Devices panel',
          'Test microphone by speaking and watching the VU meter',
        ],
      };

    case 'linux':
      return {
        platform,
        microphoneSetup: 'Select your microphone from the dropdown menu.',
        systemAudioSetup: 'Configure PulseAudio monitor source.',
        installInstructions: `
# Linux System Audio Setup (PulseAudio)

1. Install PulseAudio (usually pre-installed):
   sudo apt-get install pulseaudio pavucontrol

2. Load monitor module (if not already loaded):
   pactl load-module module-loopback

3. Create null sink for routing (optional, for hearing audio):
   pactl load-module module-null-sink sink_name=capture_sink

4. Set default monitor source:
   pactl set-default-source capture_sink.monitor

5. Use pavucontrol (GUI) to route audio:
   - Recording tab: Set LemonChat to use Monitor of <your output>
   - Playback tab: Route applications to null sink

## Alternative: PipeWire (Modern Linux)
If using PipeWire instead of PulseAudio:
   pw-loopback -C alsa_output.pci-0000_00_1f.3.analog-stereo

Verify with:
   pactl list sources | grep -i monitor
`,
        verificationSteps: [
          'Run "pactl list sources" and verify monitor source exists',
          'Play audio and run "pavucontrol" to see input levels',
          'Test microphone with "arecord -L" to list devices',
        ],
      };

    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}

export function getDefaultSystemAudioDevice(): string | null {
  const platform = process.platform;

  switch (platform) {
    case 'darwin':
      return 'BlackHole 2ch';
    case 'win32':
      return 'Stereo Mix';
    case 'linux':
      return 'Monitor of Built-in Audio';
    default:
      return null;
  }
}

export function getSystemAudioInstructions(): string {
  const guide = getAudioSetupGuide();
  return guide.installInstructions;
}

