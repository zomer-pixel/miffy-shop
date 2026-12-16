param([switch]$Aislado,[switch]$CrearAdmin,[string]$Xampp='C:/xampp',[string]$Datos)
$ErrorActionPreference='Stop'
$bin=Join-Path $Xampp 'mysql/bin'
if(!(Test-Path (Join-Path $bin 'mysql.exe'))){throw 'No se encontró MariaDB de XAMPP. Indica la ruta con -Xampp.'}
if($Aislado){
 $env:DB_HOST='127.0.0.1'
 $env:DB_PORT='3317'
 $env:DB_USER='root'
 $env:DB_PASSWORD=''
 if(!$Datos){$Datos=Join-Path $PSScriptRoot '.local-db'}
 $Datos=[IO.Path]::GetFullPath($Datos)
 if(!(Test-Path (Join-Path $Datos 'mysql'))){
  & "$bin/mysql_install_db.exe" "--datadir=$Datos" '--port=3317'
  if($LASTEXITCODE){throw 'Falló la inicialización del directorio local.'}
 }
 & "$bin/mysqladmin.exe" -h 127.0.0.1 -P 3317 -u root ping 2>$null
 if($LASTEXITCODE){
  Start-Process "$bin/mysqld.exe" -WindowStyle Hidden -ArgumentList @('--no-defaults',('--datadir="{0}"' -f $Datos),'--port=3317','--bind-address=127.0.0.1','--console') -RedirectStandardOutput (Join-Path $Datos 'miffy-db.log') -RedirectStandardError (Join-Path $Datos 'miffy-db-error.log')
  for($i=0;$i -lt 20;$i++){& "$bin/mysqladmin.exe" -h 127.0.0.1 -P 3317 -u root ping 2>$null;if(!$LASTEXITCODE){break};Start-Sleep 1}
 }
 $serverPath=& "$bin/mysql.exe" -h 127.0.0.1 -P 3317 -u root -N -B -e 'SELECT @@datadir'
 if($LASTEXITCODE -or ($serverPath -replace '\\','/').TrimEnd('/') -ine ($Datos -replace '\\','/').TrimEnd('/')){throw 'El puerto 3317 corresponde a otro directorio MariaDB.'}
}
$hostDb=if($env:DB_HOST){$env:DB_HOST}else{'127.0.0.1'}
$portDb=if($env:DB_PORT){$env:DB_PORT}else{'3306'}
$userDb=if($env:DB_USER){$env:DB_USER}else{'root'}
$env:MYSQL_PWD=$env:DB_PASSWORD
$schema=(Join-Path $PSScriptRoot 'Backend/bd.sql').Replace('\','/')
try{
 & "$bin/mysql.exe" -h $hostDb -P $portDb -u $userDb --default-character-set=utf8mb4 -e "source $schema"
 if($LASTEXITCODE){throw 'No se pudo importar la base. Revisa que MySQL de XAMPP esté activo y sus credenciales.'}
}finally{Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue}
if(!$env:APP_ORIGIN){$env:APP_ORIGIN='http://127.0.0.1:3030'}
if(!(Test-Path "$PSScriptRoot/Backend/node_modules")){
 npm.cmd --prefix "$PSScriptRoot/Backend" ci --no-audit --no-fund
 if($LASTEXITCODE){throw 'No se instalaron las dependencias del backend.'}
}
if(!(Test-Path "$PSScriptRoot/Frontend/dist/index.html")){
 npm.cmd --prefix "$PSScriptRoot/Frontend" ci --no-audit --no-fund
 if($LASTEXITCODE){throw 'No se instalaron las dependencias del frontend.'}
 npm.cmd --prefix "$PSScriptRoot/Frontend" run build
 if($LASTEXITCODE){throw 'No se compiló el frontend.'}
}
Push-Location "$PSScriptRoot/Backend"
try{
 if($CrearAdmin){
  $env:MIFFY_ADMIN_EMAIL=Read-Host 'Correo de administración'
  $secret=Read-Host 'Contraseña fuerte' -AsSecureString
  $env:MIFFY_ADMIN_PASSWORD=[System.Net.NetworkCredential]::new('',$secret).Password
  try{npm.cmd run admin;if($LASTEXITCODE){throw 'No se creó la cuenta administradora.'}}finally{Remove-Item Env:MIFFY_ADMIN_PASSWORD -ErrorAction SilentlyContinue}
 }
 npm.cmd start
}finally{Pop-Location}
