"""Build and check an Intel Mac application using Mixxx's pinned target SDK."""
import hashlib
import os
from pathlib import Path
import platform
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SDK = 'mixxx-deps-2.5-x64-osx-min1100-release-40c29ff'
TRIPLET = 'x64-osx-min1100-release'
DIGEST = 'a9b7dd2cb9ab00db6d05ac1f05aab933ed0ab2697f71db1a1bad70305befcf1b'
URL = f'https://downloads.mixxx.org/dependencies/2.5-rel/macOS/{SDK}.zip'


def run(*args):
    subprocess.run(args, cwd=ROOT, check=True)


def dependencies():
    cache = ROOT / 'vendor'
    cache.mkdir(exist_ok=True)
    sdk = cache / SDK
    if not sdk.exists():
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            archive = Path(tmp) / 'dependencies.zip'
            run('curl', '-fL', '--retry', '3', '-o', archive, URL)
            with archive.open('rb') as stream:
                if hashlib.file_digest(stream, 'sha256').hexdigest() != DIGEST:
                    raise SystemExit('Unexpected Mixxx dependency checksum')
            run('unzip', '-q', archive, '-d', tmp)
            (Path(tmp) / SDK).rename(sdk)
    if not (sdk/'installed'/TRIPLET).is_dir() or not (sdk/'scripts/buildsystems/vcpkg.cmake').is_file():
        raise SystemExit(f'Incomplete x64 dependency tree at {sdk}')
    return sdk


def main():
    if sys.platform != 'darwin' or platform.machine() != 'x86_64':
        raise SystemExit('Use a native x86_64 Python on an Intel Mac.')
    os.environ.update(MIXXX_VCPKG_ROOT=str(dependencies()), VCPKG_TARGET_TRIPLET=TRIPLET,
                      CMAKE_GENERATOR='Ninja', DM_BUILD_DIR='build-x64')
    os.environ.setdefault('CMAKE_BUILD_PARALLEL_LEVEL', '3')
    run(sys.executable, 'tools/build.py', '-DCMAKE_OSX_ARCHITECTURES=x86_64',
        '-DCMAKE_OSX_DEPLOYMENT_TARGET=11.0', '-DMACOS_BUNDLE_NAME=DeckMentor',
        '-DMACOS_BUNDLE_IDENTIFIER=io.github.mrjanhorak.deckmentor',
        '-DOPTIMIZE=portable', '-DBULK=ON', '-DHID=ON')
    run('cmake', '--build', 'build-x64', '--target', 'mixxx_pack_license')
    run(ROOT/'build-x64/mentor-test')
    dist = ROOT/'dist'
    dist.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dist) as tmp:
        run('cmake','--install','build-x64','--prefix',tmp)
        app = Path(tmp)/'DeckMentor.app'
        binary = app/'Contents/MacOS/DeckMentor'
        run('lipo',binary,'-verify_arch','x86_64')
        run('codesign','--verify','--deep','--strict',app)
        if not (app/'Contents/Resources/controllers/Pioneer-DDJ-SB.midi.xml').is_file():
            raise SystemExit('Missing DDJ-SB mapping')
        subprocess.run([binary, '--version'], check=True, timeout=60)
        bundle = Path(tmp)/'DeckMentor-macOS-x64.zip'
        run('ditto','-c','-k','--keepParent',app,bundle)
        bundle.replace(dist/bundle.name)


if __name__ == '__main__':
    main()
