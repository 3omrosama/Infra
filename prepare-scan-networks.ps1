$ErrorActionPreference = 'Stop'
$outputPath = Join-Path $PSScriptRoot '.scan-runtime.env'
$cidr = ''

function Test-PrivateIPv4([string]$Address) {
  return $Address -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)'
}

try {
  $routes = Get-NetRoute -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0' -ErrorAction Stop |
    Sort-Object RouteMetric, InterfaceMetric

  foreach ($route in $routes) {
    $adapter = Get-NetAdapter -InterfaceIndex $route.InterfaceIndex -ErrorAction SilentlyContinue
    if ($adapter -and $adapter.Name -match '(?i)(virtual|vmware|hyper-v|vethernet|docker|wsl|loopback|vpn|tailscale|zerotier)') { continue }

    $address = Get-NetIPAddress -InterfaceIndex $route.InterfaceIndex -AddressFamily IPv4 -AddressState Preferred -ErrorAction SilentlyContinue |
      Where-Object { Test-PrivateIPv4 $_.IPAddress } |
      Select-Object -First 1
    if (-not $address) { continue }

    $prefix = [int]$address.PrefixLength
    $bytes = [System.Net.IPAddress]::Parse($address.IPAddress).GetAddressBytes()
    $bits = -join ($bytes | ForEach-Object { [Convert]::ToString($_, 2).PadLeft(8, '0') })
    $networkBits = $bits.Substring(0, $prefix).PadRight(32, '0')
    $networkBytes = for ($i = 0; $i -lt 4; $i++) { [Convert]::ToByte($networkBits.Substring($i * 8, 8), 2) }
    $network = ([System.Net.IPAddress]::new([byte[]]$networkBytes)).ToString()
    $cidr = "$network/$prefix"
    break
  }
} catch {
  Write-Error "LAN detection failed: $($_.Exception.Message)"
  exit 1
}

Set-Content -LiteralPath $outputPath -Value "ESXI_SCAN_CIDRS=$cidr" -Encoding ascii
if ($cidr) { Write-Host "ESXi discovery will scan $cidr on TCP port 443." }
else { Write-Warning 'No private LAN was detected; ESXi discovery will report that no scan network is configured.' }
