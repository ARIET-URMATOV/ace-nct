"""
Downloads the ФИПИ open task bank for math (ОГЭ and ЕГЭ профильного уровня) as raw HTML pages.

    python3 scripts/fipi/fetch.py data/fipi/raw

Pages are fetched one by one with a pause, and skipped when already downloaded.
"""
import pathlib
import re
import ssl
import subprocess
import sys
import tempfile
import time

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:130.0) Gecko/20100101 Firefox/130.0"
PROJECTS = {
    "ege": ("ege", "AC437B34557F88EA4115D2F374B0A07B"),  # Математика. Профильный уровень
    "oge": ("oge", "DE0E276E497AB3784C3FC4CC20248DC0"),  # Математика
}


# The ФИПИ servers do not send their intermediate certificate, so the chain cannot be verified
# from the system roots alone. The intermediate is published by GlobalSign (the AIA address in the
# site certificate); it is added to the system bundle, and the chain must still end at a trusted root.
INTERMEDIATE = "http://secure.globalsign.com/cacert/gsgccr3dvtlsca2020.crt"
SYSTEM_BUNDLES = [
    ssl.get_default_verify_paths().cafile or "",
    "/etc/pki/ca-trust/extracted/pem/tls-ca-bundle.pem",
    "/etc/ssl/certs/ca-certificates.crt",
    "/etc/ssl/cert.pem",
]


def ca_bundle():
    system = next((p for p in SYSTEM_BUNDLES if p and pathlib.Path(p).is_file()), None)
    if system is None:
        sys.exit("No system CA bundle found.")
    tmp = pathlib.Path(tempfile.mkdtemp())
    der = tmp / "intermediate.crt"
    subprocess.run(["curl", "-sS", "--fail", "--max-time", "60", "-o", str(der), INTERMEDIATE], check=True)
    pem = ssl.DER_cert_to_PEM_cert(der.read_bytes())
    bundle = tmp / "bundle.pem"
    bundle.write_text(pathlib.Path(system).read_text() + "\n" + pem)
    return str(bundle)


def main(out_dir):
    cacert = ca_bundle()
    out = pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for name, (host, proj) in PROJECTS.items():
        page, total = 0, None
        while True:
            path = out / f"{name}_{page:03}.html"
            if not path.exists():
                url = f"https://{host}.fipi.ru/bank/questions.php?proj={proj}&page={page}&pagesize=100"
                subprocess.run(["curl", "-sS", "--fail", "--cacert", cacert, "--max-time", "60", "-A", UA, "-H", "Accept-Language: ru-RU,ru", "-o", str(path), url], check=True)
                time.sleep(1.5)
            text = path.read_bytes().decode("cp1251", "replace")
            if total is None:
                total = int(re.search(r"setQCount\((\d+)", text).group(1))
                print(name, "tasks:", total)
            count = text.count('class="qblock"')
            page += 1
            if count == 0 or page * 100 >= total:
                break


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data/fipi/raw")
