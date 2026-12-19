"""Configure the patched desktop target using the platform's Mixxx toolchain."""
import os
from pathlib import Path
import platform
import subprocess
import sys

root=Path(__file__).resolve().parents[1]
os.chdir(root)
build=os.environ.get('DM_BUILD_DIR','build')
subprocess.run([sys.executable, 'tools/prepare.py'],check=True)
options=['-DQT6=ON','-DQML=OFF','-DBUILD_TESTING=OFF','-DBUILD_BENCH=OFF',
         '-DENGINEPRIME=OFF','-DKEYFINDER=OFF','-DCMAKE_BUILD_TYPE=Release']
if sys.platform=='win32':
    options.extend(['-DFFMPEG=OFF','-DMEDIAFOUNDATION=ON','-DMAD=ON','-DHID=ON'])
elif sys.platform=='darwin':
    options.extend(['-DCOREAUDIO=ON','-DMACOS_BUNDLE=ON'])
    if 'arm64' in os.environ.get('VCPKG_TARGET_TRIPLET','') and platform.machine()=='x86_64':
        options.append('-DCMAKE_OSX_ARCHITECTURES=arm64')
subprocess.run(['cmake','-S','vendor/mixxx-2.5.7','-B',build,*options,*sys.argv[1:]],check=True)
subprocess.run(['cmake','--build',build,'--config','Release','--target','mentor-test','mixxx'],check=True)
