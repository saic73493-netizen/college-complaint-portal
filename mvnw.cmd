@echo off
setlocal
set "DIR=%~dp0"
java "-Dmaven.multiModuleProjectDirectory=%DIR%." -cp "%DIR%.mvn\wrapper\maven-wrapper.jar" org.apache.maven.wrapper.MavenWrapperMain %*
