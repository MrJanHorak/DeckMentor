[Setup]
AppId=io.github.mrjanhorak.deckmentor.dev
AppName=DeckMentor
AppVersion=0.1-dev
AppPublisher=DeckMentor contributors
AppPublisherURL=https://github.com/MrJanHorak/DeckMentor
DefaultDirName={localappdata}\Programs\DeckMentor
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\dist
OutputBaseFilename=DeckMentor-Windows-x64-Setup
Compression=lzma2/normal
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\mixxx.exe
DisableProgramGroupPage=yes

[Files]
Source: "..\dist\DeckMentor\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\DeckMentor"; Filename: "{app}\mixxx.exe"; WorkingDir: "{app}"
