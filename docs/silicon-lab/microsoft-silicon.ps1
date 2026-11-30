[CmdletBinding()]
param([string]$ArchiveDir=$PSScriptRoot,[string]$OutputDir,[switch]$Handoff)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
# EMBEDDED_ARCHIVES
if (-not $OutputDir) {
    $root = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { [IO.Path]::GetTempPath() }
    $OutputDir = Join-Path $root ('ComputerWisdom/HEX64/'+[guid]::NewGuid().ToString())
}
[IO.Directory]::CreateDirectory($OutputDir) | Out-Null
$cfg=[ordered]@{
 ethereum=@{chain=1;id=15397158618;size=89779;digest='860be22cecb1124a092cafc8598a130cbbc2a4dc23eb17ff815ec769fc32fb33';cbeth='0xbe9895146f7af43049ca1c1ae358b0541ea49704';urls=@('https://ethereum-rpc.publicnode.com','https://eth.drpc.org')}
 base=@{chain=8453;id=15397594231;size=13334;digest='8306964430002fb30831534520b8ee2bf8b5c175e96977d267bd17712ea973b8';cbeth='0x2ae3f1ec7f1f5012cfeab0185bfc7aa3cf0dec22';urls=@('https://mainnet.base.org','https://base-rpc.publicnode.com')}
}
function Check($ok,[string]$why){if(-not $ok){throw $why}}
function Hash([byte[]]$b){[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($b)).ToLowerInvariant()}
function HexBytes([string]$s){Check ($s -cmatch '^0x(?:[0-9a-fA-F]{2})*$') 'Invalid hex'; return ,([Convert]::FromHexString($s.Substring(2)))}
function Number([string]$s){Check ($s -cmatch '^0x[0-9a-fA-F]+$') 'Invalid quantity'; [Numerics.BigInteger]::Parse('0'+$s.Substring(2),[Globalization.NumberStyles]::AllowHexSpecifier)}
function Word([string]$s){Check ($s -cmatch '^0x[0-9a-fA-F]{64}$') 'Invalid ABI word'; Number $s}
function Symbol([string]$s){
 [byte[]]$b=HexBytes $s
 Check ($b.Length -ge 64) 'ABI string length'
 Check ((Word ('0x'+[Convert]::ToHexString($b[0..31]))) -eq 32) 'ABI string offset'
 $n=Word ('0x'+[Convert]::ToHexString($b[32..63]))
 Check ($n -ge 1 -and $n -le 32 -and $b.Length -eq 96) 'ABI string size'
 for($k=64+[int]$n;$k -lt $b.Length;$k++){Check ($b[$k] -eq 0) 'ABI padding'}
 for($k=64;$k -lt 64+[int]$n;$k++){Check ($b[$k] -le 127) 'ABI ASCII'}
 [Text.Encoding]::ASCII.GetString($b,64,[int]$n)
}
function J($v){ConvertTo-Json -InputObject $v -Compress -Depth 100}
function Same($a,$b,[string]$why){Check ((J $a) -ceq (J $b)) $why}
function Header($b){
 $out=[ordered]@{}
 foreach($k in @('number','hash','stateRoot','timestamp','baseFeePerGas')){$out[$k]=$b[$k]}
 foreach($k in @('hash','stateRoot')){Check ($out[$k] -cmatch '^0x[0-9a-fA-F]{64}$') 'Header hash'}
 foreach($k in @('number','timestamp','baseFeePerGas')){[void](Number $out[$k])}
 $out
}
function Take($rows,[ref]$i,[string]$method,[object[]]$params){
 $row=$rows[$i.Value];$i.Value++
 Same $row.request ([ordered]@{jsonrpc='2.0';id=$i.Value;method=$method;params=$params}) 'RPC request mismatch'
 $a=$row.response
 Check ($a.jsonrpc -ceq '2.0' -and $a.id -eq $i.Value -and -not $a.Contains('error') -and $a.Contains('result') -and -not $row.Contains('errors')) 'RPC envelope'
 Check ($row.response_sha256 -cmatch '^[0-9a-f]{64}$') 'Recorded digest format'
 return ,$a.result
}
function Replay($net,$r,$t){
 $c=$cfg[$net]
 Check ($r.network -ceq $net -and $r.expected_chain_id -eq $c.chain -and $r.run_id -ceq '46460322333' -and $r.run_attempt -ceq '1' -and $r.checkout_sha -ceq 'a69b734277cc2d212e5a8133a893ad89c54cee22') 'Run binding'
 Check ($r.gate -ceq 'PASS' -and $r.authority_created -eq $false -and $r.transactions -eq 0 -and $r.wallet_reads -eq 0 -and $r.reserve_proof -ceq 'NOT_ESTABLISHED') 'Scope boundary'
 Check ($t.Count -eq 2) 'Provider count'
 $tag=$r.matched.block.number;$heads=@();$first=$null;$count=0
 foreach($url in $c.urls){
  Check ($t.Contains($url)) 'Provider missing'
  $rows=$t[$url];Check ($rows.Count -eq 12) 'Record count'
  $i=0
  Check ((Number (Take $rows ([ref]$i) 'eth_chainId' @())) -eq $c.chain) 'Chain mismatch'
  $h=Header (Take $rows ([ref]$i) 'eth_getBlockByNumber' @('finalized',$false))
  $heads+=Number $h.number
  Same $h $r.reported_finalized_heads[$url] 'Finalized head mismatch'
  $b=Header (Take $rows ([ref]$i) 'eth_getBlockByNumber' @($tag,$false))
  Check ($b.number -ceq $tag -and (Number $tag) -le (Number $h.number)) 'Block height/finality'
  $assets=[ordered]@{}
  foreach($ticker in @('cbETH','cbBTC')){
   $addr=if($ticker -ceq 'cbETH'){$c.cbeth}else{'0xcbb7c0000ab88b473b1f5afd9ef808440eed33bf'}
   $dec=if($ticker -ceq 'cbETH'){18}else{8}
   [byte[]]$code=HexBytes (Take $rows ([ref]$i) 'eth_getCode' @($addr,$tag))
   Check ($code.Length -gt 0) 'Empty code'
   $supply=Word (Take $rows ([ref]$i) 'eth_call' @(([ordered]@{to=$addr;data='0x18160ddd'}),$tag))
   $actualdec=Word (Take $rows ([ref]$i) 'eth_call' @(([ordered]@{to=$addr;data='0x313ce567'}),$tag))
   $sym=Symbol (Take $rows ([ref]$i) 'eth_call' @(([ordered]@{to=$addr;data='0x95d89b41'}),$tag))
   Check ($actualdec -eq $dec -and $sym -ceq $ticker) 'Token metadata'
   $assets[$ticker]=[ordered]@{address=$addr;symbol=$sym;decimals=$dec;total_supply_raw=$supply.ToString([Globalization.CultureInfo]::InvariantCulture);code_bytes=$code.Length;runtime_code_sha256=(Hash $code)}
  }
  Same (Header (Take $rows ([ref]$i) 'eth_getBlockByNumber' @($tag,$false))) $b 'Block drift'
  Check ($i -eq 12) 'Extra RPC'
  $obs=[ordered]@{block=$b;native_asset='ETH';assets=$assets}
  Same $obs $r.provider_observations[$url] 'Provider receipt mismatch'
  Same $obs $r.matched 'Matched receipt mismatch'
  if($null -eq $first){$first=$obs}else{Same $first $obs 'Provider disagreement'}
  $count+=$i
 }
 $min=if($heads[0] -lt $heads[1]){$heads[0]}else{$heads[1]}
 Check ((Number $tag) -eq $min) 'Common finalized height mismatch'
 [ordered]@{rpc_records=$count;matched=$first}
}
function ReadMember($zip,[string]$name){
 $entry=$zip.GetEntry($name);Check ($null -ne $entry -and $entry.Length -lt 5000000) 'Missing/oversized ZIP member'
 $stream=$entry.Open();$m=[IO.MemoryStream]::new()
 try{$stream.CopyTo($m);return ,$m.ToArray()}finally{$stream.Dispose();$m.Dispose()}
}
$receipt=[ordered]@{schema='jsonwisdom.hex64.microsoft-dotnet-witness.v1';run_id='46460322333';witness='POWERSHELL_DOTNET';host_os=[Environment]::OSVersion.Platform.ToString();powershell_version=$PSVersionTable.PSVersion.ToString();networks=[ordered]@{};negative_controls=[ordered]@{};verdict='HOLD';raw_http_byte_verification='HOLD';consensus_verification='HOLD';reserve_verification='HOLD';historical_A380='UNKNOWN';authority_created=$false;repository_writes=$false;wallet_writes=$false;signature=$null;live_rpc_requery=$false}
try {
 foreach($net in $cfg.Keys){
  $c=$cfg[$net]
  [byte[]]$raw=if(Test-Path variable:EmbeddedArchives){[Convert]::FromBase64String($EmbeddedArchives[$net])}else{[IO.File]::ReadAllBytes((Join-Path $ArchiveDir "hex64-$net-original.zip"))}
  Check ($raw.Length -eq $c.size -and (Hash $raw) -ceq $c.digest) 'Archive size/digest mismatch'
  $mem=[IO.MemoryStream]::new($raw,$false);$zip=[IO.Compression.ZipArchive]::new($mem,[IO.Compression.ZipArchiveMode]::Read)
  try{
   Check ($zip.Entries.Count -eq 2) 'Unexpected ZIP members'
   [byte[]]$rb=ReadMember $zip 'evm-receipt.json';[byte[]]$tb=ReadMember $zip 'evm-rpc-trace.json'
  }finally{$zip.Dispose();$mem.Dispose()}
  $r=ConvertFrom-Json -InputObject ([Text.Encoding]::UTF8.GetString($rb)) -AsHashtable -Depth 100 -DateKind String
  $t=ConvertFrom-Json -InputObject ([Text.Encoding]::UTF8.GetString($tb)) -AsHashtable -Depth 100 -DateKind String
  $result=Replay $net $r $t
  $receipt.networks[$net]=[ordered]@{artifact_id=$c.id;archive_sha256=(Hash $raw);receipt_sha256=(Hash $rb);trace_sha256=(Hash $tb);rpc_records=$result.rpc_records;matched=$result.matched;verdict='PASS'}
  foreach($kind in @('chain','selector','supply','extra')){
   $copy=ConvertFrom-Json -InputObject (J $t) -AsHashtable -Depth 100 -DateKind String
   $url=$c.urls[0]
   switch($kind){
    chain {$copy[$url][0].response.result='0x0'}
    selector {$copy[$url][4].request.params[0].data='0xdeadbeef'}
    supply {$copy[$url][4].response.result='0x'+('00'*32)}
    extra {$copy[$url]=@($copy[$url])+@($copy[$url][0])}
   }
   $rejected=$false;try{[void](Replay $net $r $copy)}catch{$rejected=$true}
   Check $rejected "Mutation accepted: $net/$kind"
   $receipt.negative_controls["$net/$kind"]='REJECTED'
  }
 }
 $receipt.verdict='PASS';$receipt.verdict_scope='Original ZIP integrity and captured RPC semantic replay only'
}catch{
 $receipt.verdict='FAIL';$receipt.error=$_.Exception.Message
}
$receipt.generated_utc=[DateTimeOffset]::UtcNow.ToString('o')
$file=Join-Path $OutputDir 'HEX64_MICROSOFT_WITNESS.json'
[IO.File]::WriteAllText($file,(ConvertTo-Json -InputObject $receipt -Depth 100)+"`n",[Text.UTF8Encoding]::new($false))
$voice="HEX64. Microsoft Silicon. $($receipt.verdict). $($receipt.networks.Count) networks replayed. $($receipt.negative_controls.Count) negative controls rejected. Raw HTTP bytes, consensus and reserve proof remain HOLD. No authority created."
Write-Host $voice
Write-Host "Receipt: $file"
Write-Host "SHA256: $((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant())"
if($Handoff -and $IsWindows){
 $work="COINBASEKID / HEX64. Review this actual PowerShell execution receipt. Distinguish observed claims, inference and HOLD. Do not claim to have run the machine yourself. No wallets, payments, repo writes or authority. Explain the result to a learner."
 try{Set-Clipboard -Value ($work+[Environment]::NewLine+[IO.File]::ReadAllText($file));Write-Host 'Receipt and review request copied. Paste into Copilot.'}catch{Write-Warning 'Clipboard unavailable; open the receipt file.'}
 try{Start-Process 'https://copilot.microsoft.com/'}catch{Write-Warning 'Could not open Copilot.'}
 try{$speaker=New-Object -ComObject SAPI.SpVoice;[void]$speaker.Speak($voice)}catch{Write-Warning 'Windows voice unavailable.'}
}
if($receipt.verdict -ne 'PASS'){exit 1}
