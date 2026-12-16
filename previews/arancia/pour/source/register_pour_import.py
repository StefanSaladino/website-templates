"""Load the hyphenated D2a module without duplicating its geometry."""
from pathlib import Path
import importlib.util
def load_registration():
    spec=importlib.util.spec_from_file_location("register_pour",Path(__file__).with_name("register-pour.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
