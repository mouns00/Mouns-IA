set -e
SDK=/home/claude/android-sdk; mkdir -p $SDK; cd $SDK
if [ ! -x cmdline-tools/latest/bin/sdkmanager ]; then
  Z=$(curl -s https://dl.google.com/android/repository/repository2-1.xml | grep -o 'commandlinetools-linux-[0-9]*_latest.zip' | sort -V | tail -1)
  curl -s -o clt.zip https://dl.google.com/android/repository/$Z && unzip -q -o clt.zip -d tmp && mkdir -p cmdline-tools && rm -rf cmdline-tools/latest && mv tmp/cmdline-tools cmdline-tools/latest && rm -rf tmp clt.zip
fi
yes | cmdline-tools/latest/bin/sdkmanager --sdk_root=$SDK --licenses >/dev/null 2>&1 || true
cmdline-tools/latest/bin/sdkmanager --sdk_root=$SDK "platforms;android-36" "build-tools;35.0.0" 2>&1 | grep -v '^\[' | tail -3
cd /home/claude/apk/proj && echo "sdk.dir=$SDK" > local.properties
./gradlew assembleRelease --no-daemon --console=plain 2>&1 | grep -E "BUILD|FAIL|error|What went wrong" | head -20
ls -la app/build/outputs/apk/release/
