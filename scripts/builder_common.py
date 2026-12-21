"""Helpers shared by the builder and the dataset tool. Standard library only, so that both can
explain missing packages instead of crashing on their first import."""
import re
import sys
import unicodedata
from importlib.util import find_spec
from pathlib import Path

REQUIREMENTS = Path(__file__).resolve().parent / "requirements.txt"
MISSING_PACKAGES = 3  # exit code of the builder when packages are missing


def missing_packages():
    """Packages from requirements.txt this Python cannot find. Each one is imported under its install name."""
    lines = (x.split("#")[0].strip() for x in REQUIREMENTS.read_text(encoding="utf-8").splitlines())
    names = [re.match(r"[A-Za-z0-9_]+", x).group() for x in lines if x]
    return [n for n in names if find_spec(n) is None]


def install_command():
    """The command for the Python that is running, to be typed in the project folder."""
    return f"{Path(sys.executable).stem or 'python'} -m pip install -r scripts/requirements.txt"


def slugify(s):
    s = s.replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss").replace("Ä", "ae").replace("Ö", "oe").replace("Ü", "ue")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
