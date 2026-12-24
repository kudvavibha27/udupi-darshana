@echo off
setlocal
title Build the Udupi Darshana Android app
cd /d "%~dp0"
echo.
echo  1 = Test app, to install on your own phone
echo  2 = Play Store file, for Play Console
echo.
set "PICK="
set /p PICK= Type 1 or 2 and press Enter: 
if "%PICK%"=="1" goto tools
if "%PICK%"=="2" goto tools
echo  Please run this again and type 1 or 2.
goto end

:tools
set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if not exist "%JAVA_HOME%\bin\java.exe" set "JAVA_HOME=%LOCALAPPDATA%\Programs\Android Studio\jbr"
if not exist "%JAVA_HOME%\bin\java.exe" goto nostudio
if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not exist "%ANDROID_HOME%\platform-tools" goto nosdk
for /f %%d in ('powershell -NoProfile -Command "Get-Date -Format yyMMddHH"') do set "APP_BUILD=%%d"
cd android
if "%PICK%"=="2" goto store

echo.
echo  Building the test app. The first time takes 5 to 15 minutes.
call gradlew.bat assembleDebug || goto failed
copy /y app\build\outputs\apk\debug\app-debug.apk "%~dp0Udupi-Darshana-test.apk" >nul || goto failed
echo.
echo  DONE. Send Udupi-Darshana-test.apk to your phone and open it there.
explorer /select,"%~dp0Udupi-Darshana-test.apk"
goto end

:store
set "KEYDIR=%USERPROFILE%\Documents\Udupi-App-Key"
set "KEY_FILE=%KEYDIR%\udupi.jks"
echo.
echo  The signing key proves that updates come from you.
echo  Keep the folder Documents\Udupi-App-Key and its password in two safe places.
echo  Never send either to anyone, or to Claude.
echo.
if exist "%KEY_FILE%" goto askpass
echo  No key yet, so one is made now. Choose a password of 8 or more letters and digits only.
:askpass
set "KEY_PASSWORD="
set /p KEY_PASSWORD= Key password: 
if not defined KEY_PASSWORD goto askpass
if exist "%KEY_FILE%" goto bundle
if not exist "%KEYDIR%" mkdir "%KEYDIR%"
"%JAVA_HOME%\bin\keytool.exe" -genkeypair -keystore "%KEY_FILE%" -alias udupi -keyalg RSA -keysize 2048 -validity 10000 -storepass:env KEY_PASSWORD -dname "CN=Udupi Darshana, C=IN" || goto failed
:bundle
echo.
echo  Building the Play Store file. The first time takes 5 to 15 minutes.
call gradlew.bat bundleRelease || goto failed
copy /y app\build\outputs\bundle\release\app-release.aab "%~dp0Udupi-Darshana-play-store.aab" >nul || goto failed
echo.
echo  DONE. Upload Udupi-Darshana-play-store.aab in Play Console.
explorer /select,"%~dp0Udupi-Darshana-play-store.aab"
goto end

:nostudio
echo  Android Studio was not found in the usual place. Tell Claude.
goto end
:nosdk
echo  Open Android Studio once and let it finish its first setup. Then run this again.
goto end
:failed
echo.
echo  It did not finish. Send Claude a picture of the red or last lines above.
echo  Do not include your key password in the picture.
:end
echo.
pause
