"""Install a new copy using only the public dashboard files."""
import argparse
from pathlib import Path
import shutil

FILES = """app.js budget.js config.js contents.js dashboard.js floor.js index.html
manifest.webmanifest orbit.css orbit.js solar.js style.css assets/icon.svg
assets/labels.svg assets/plan.svg assets/roof.svg""".split()


def install(config):
    source = Path(__file__).resolve().parent / "dashboard"
    config = config.expanduser().resolve()
    if not (config / "configuration.yaml").is_file():
        raise SystemExit("Choose the configuration directory containing configuration.yaml.")
    target = config / "www" / "orbit"
    if target.exists() or target.is_symlink():
        raise SystemExit(f"Existing installation left intact at {target}")
    for name in FILES:
        if not (source / name).is_file() or (source / name).is_symlink():
            raise SystemExit(f"Missing or invalid file {name}")
    target.mkdir(parents=True)
    (target / "assets").mkdir()
    for name in FILES:
        shutil.copyfile(source / name, target / name)
    print(f"Installed in {target}. Open /local/orbit/index.html on your Home Assistant server.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path, help="Home Assistant configuration directory")
    install(parser.parse_args().config)
