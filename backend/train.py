"""Train and inspect the local career classifier."""
from backend.ai import train_model, DATA
import pandas as pd
from sklearn.model_selection import StratifiedKFold, cross_val_score

if __name__ == "__main__":
    data = pd.read_csv(DATA / "profiles.csv")
    scores = cross_val_score(train_model(), data["profile"], data["role"], cv=StratifiedKFold(3, shuffle=True, random_state=42))
    print("Sample-data cross-validation accuracy:", round(scores.mean(), 3))
    print("The API trains the small model from the bundled dataset at startup.")

