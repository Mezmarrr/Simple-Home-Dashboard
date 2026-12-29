"""Install a new copy using only the public dashboard files."""
import argparse
from pathlib import Path
import shutil

FILES = """jarvis.js themes.css themes.js calendar.js calendar.css hub.js hub.css app.js budget.js config.js contents.js dashboard.js floor.js index.html
manifest.webmanifest orbit.css orbit.js solar.js style.css assets/icon.svg
assets/labels.svg assets/plan.svg assets/roof.svg""".split()


def install(config, family=False):
    source = Path(__file__).resolve().parent / "dashboard"
    config = config.expanduser().resolve()
    if not (config / "configuration.yaml").is_file():
        raise SystemExit("Choose the configuration directory containing configuration.yaml.")
    target = config / "www" / "orbit"
    if target.exists() or target.is_symlink():
        raise SystemExit("Existing installation left intact.")
    component = config / "custom_components" / "family_hub"
    profile = config / "orbit-family.json"
    if family and (component.exists() or component.is_symlink() or profile.exists() or profile.is_symlink()):
        raise SystemExit("Family Hub files already exist. See the upgrade notes.")
    for name in FILES:
        if not (source / name).is_file() or (source / name).is_symlink():
            raise SystemExit(f"Missing or invalid file {name}")
    target.mkdir(parents=True)
    (target / "assets").mkdir()
    for name in FILES:
        shutil.copyfile(source / name, target / name)
    if family:
        component.mkdir(parents=True)
        for name in ("__init__.py", "manifest.json"):
            shutil.copyfile(source.parent / "custom_components" / "family_hub" / name, component / name)
        profile.touch(mode=0o600, exist_ok=False)
        profile.write_bytes((source.parent / "orbit-family.example.json").read_bytes())
        print("Replace the placeholders in orbit-family.json.")
        print("Allow Home Assistant to read the file. Add family_hub: to configuration.yaml and restart.")
    print("Installed. Open /local/orbit/index.html on your Home Assistant server.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path, help="Home Assistant configuration directory")
    parser.add_argument("--family", action="store_true", help="Also copy the optional integration and private settings template")
    args = parser.parse_args()
    install(args.config, args.family)
