"""
Load and print evaluation summary from ml/outputs/evaluation.json.
Usage: python -m ml.evaluate
"""
from ml.utils import EVALUATION_PATH
import json

def main():
    if not EVALUATION_PATH.exists():
        print("No evaluation file found. Run: python -m ml.train_model")
        return
    with open(EVALUATION_PATH, encoding="utf-8") as f:
        ev = json.load(f)
    print("Model evaluation:")
    for k, v in ev.items():
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
