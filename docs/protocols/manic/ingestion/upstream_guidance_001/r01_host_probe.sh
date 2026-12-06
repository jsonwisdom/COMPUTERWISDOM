#!/usr/bin/env bash
# CI-FIRST R01: one-shot host-equivalence probe, independent curl+sha256sum client.
# Exact finding-aid links use percent-encoded parentheses; never follow redirects.
# No PR merge, deploy, storage mutation, or authority creation.
set -uo pipefail
id="${1:-}" ; out="${2:-}"
case "$id" in
  463147)
    file="Notes%20on%20Intel%20Product%20Provided%20in%20December%202016%20%28t148424790-463147-70724-2226840F%29.pdf"
    expected="fa74f8947f05068281ece6a51a5f4c0a31419613d31532b9c5e92bc3166c562f" ;;
  463148)
    file="FBI%20Product%20for%20PC%20Meeting%20%28t148424790-463148-70724-2226840F%29.pdf"
    expected="38279085f523c4cbe6ea0b7a656c9e3ab5b90612a8c9b08acebbf7f050fd576d" ;;
  463144)
    file="NSC%20Staff%20Internal%20Update%20%28t148424790-463144-70724-2226840F%29.pdf"
    expected="7b54da27ca4976af3c4b2cf095e1074e911c2a3681bd5c7ae98eb6cd4f76fab0" ;;
  *) echo "UNAPPROVED_ID" >&2; exit 2 ;;
esac
if [[ -z "$out" || ! -d "${out%/*}" && "$out" != nara-r01/* ]]; then echo "OUTPUT_PATH_UNAPPROVED" >&2; exit 2; fi
mkdir -p "$out/receipts" "$out/raw"
prefix="/sites/default/files/2023-11/"
printf 'id=%s\nexpected_prior_run_sha256=%s\nsource_finding_aid=https://obamalibrary.archives.gov/digital-research-room/finding-aids/records-national-security-advisor-susan-rice-regarding-russian-1\n' "$id" "$expected" > "$out/receipts/summary.txt"
for host in obamalibrary.archives.gov www.obamalibrary.gov; do
  url="https://${host}${prefix}${file}"
  printf '\nHOST=%s\nREQUESTED_URL=%s\n' "$host" "$url" >> "$out/receipts/summary.txt"
  node - "$host" > "$out/receipts/${host}.dns.json" <<'DNS'
const dns=require('node:dns/promises');
const h=process.argv[2], types=['CNAME','A','AAAA'];
Promise.all(types.map(async t=>{try{return {[t]:await dns.resolve(h,t)};}catch(e){return {[t]:{error:e.code||String(e)}};}}))
 .then(rows=>console.log(JSON.stringify({host:h,...Object.assign({},...rows)},null,2)))
 .catch(e=>{console.error(String(e));process.exitCode=1;});
DNS
  pdf="$out/raw/${host}.pdf"
  header="$out/receipts/${host}.headers.txt"
  metrics="$out/receipts/${host}.curl.json"
  err="$out/receipts/${host}.curl.stderr.txt"
  if curl --globoff --silent --show-error --proto '=https' --max-redirs 0 --connect-timeout 10 --max-time 30 --max-filesize 60000000 --retry 0 --dump-header "$header" --output "$pdf" --write-out '%{json}\n' "$url" >"$metrics" 2>"$err"; then rc=0; else rc=$?; fi
  code="$(jq -r '.http_code // 0' "$metrics" 2>/dev/null || echo 0)"
  printf 'curl_exit=%s\nhttp_code=%s\n' "$rc" "$code" >> "$out/receipts/summary.txt"
  if [[ "$rc" == 0 && "$code" == 200 && -s "$pdf" ]] && head -c 5 "$pdf" | grep -q '^%PDF-' && command -v pdfinfo >/dev/null && pdfinfo "$pdf" > "$out/receipts/${host}.pdfinfo.txt" 2>"$out/receipts/${host}.pdfinfo.stderr"; then
    sha="$(sha256sum "$pdf" | cut -d' ' -f1)"
    count="$(wc -c < "$pdf" | tr -d ' ')"
    pages="$(awk '$1=="Pages:"{print $2}' "$out/receipts/${host}.pdfinfo.txt")"
    printf 'sha256=%s\nbytes=%s\npages=%s\nbaseline_match=%s\n' "$sha" "$count" "$pages" "$([[ "$sha" == "$expected" ]] && echo YES || echo NO)" >> "$out/receipts/summary.txt"
    printf '%s\n' "$sha" > "$out/receipts/${host}.sha256"
  else
    printf 'sha256=UNAVAILABLE\n' >> "$out/receipts/summary.txt"
    printf 'UNAVAILABLE\n' > "$out/receipts/${host}.sha256"
    rm -f "$pdf"
  fi
done
# An exact 302 to the official alternate host is the expected result from
# the finding-aid URL; that origin does not deliver PDF bytes to hash.
alt="$(cat "$out/receipts/www.obamalibrary.gov.sha256")"
orig_code="$(jq -r '.http_code // 0' "$out/receipts/obamalibrary.archives.gov.curl.json")"
redirect="$(jq -r '.redirect_url // ""' "$out/receipts/obamalibrary.archives.gov.curl.json")"
dest_code="$(jq -r '.http_code // 0' "$out/receipts/www.obamalibrary.gov.curl.json")"
dest_url="$(jq -r '.url_effective // ""' "$out/receipts/www.obamalibrary.gov.curl.json")"
src_cname="$(jq -r '.CNAME[]? // empty' "$out/receipts/obamalibrary.archives.gov.dns.json" 2>/dev/null | head -n1)"
if [[ "$orig_code" == 302 && "$redirect" == "$dest_url" &&
      "$dest_code" == 200 && "$alt" == "$expected" &&
      "$src_cname" == "www.obamalibrary.gov" ]]; then
  printf 'finding_aid_redirect=EXACT_URL_MATCH\\norigin_body_sha256=NOT_APPLICABLE_302\\nindependent_destination_hash=MATCH\\nprovenance_chain=PASS\\n' >> "$out/receipts/summary.txt"
  exit 0
else
  printf 'finding_aid_redirect=UNVERIFIED\\norigin_body_sha256=NOT_APPLICABLE_302\\nprovenance_chain=HOLD\\n' >> "$out/receipts/summary.txt"
  exit 1
fi
