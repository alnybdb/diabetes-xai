# model_trainer.py
import pandas as pd
import numpy as np
import joblib
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

from sklearn.model_selection import train_test_split, RandomizedSearchCV
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    classification_report, ConfusionMatrixDisplay
)
from sklearn.preprocessing import StandardScaler
from imblearn.over_sampling import SMOTE

class ModelTrainer:
    def __init__(self):
        self.X_train = None
        self.y_train = None
        self.X_test  = None
        self.y_test  = None

        self.lr_pipeline  = None  # Logistic Regression pipeline
        self.rf_pipeline  = None  # Random Forest pipeline

        self.final_model  = None  # Best model
        self.best_model_name  = None  # Best model name
        self.feature_names    = None  # Feature list

    def load_data(self):
        """
        Loads 'diabetes.csv' and preprocesses:
        - Uses ALL features (except 'Outcome')
        - Uses SMOTE to balance classes
        - Performs 80/20 train-test split
        """
        df = pd.read_csv("diabetes.csv")
        df.dropna(inplace=True)

        X = df.drop(columns=['Outcome'])
        y = df['Outcome']
        self.feature_names = X.columns.tolist()

        # Train/test split
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        # Apply SMOTE for imbalance handling
        sm = SMOTE(random_state=42)
        X_train_res, y_train_res = sm.fit_resample(X_train, y_train)

        self.X_train = X_train_res
        self.y_train = y_train_res
        self.X_test  = X_test
        self.y_test  = y_test

    def train_lr_pipeline(self):
        """
        Pipeline: (Scaler) -> (LogisticRegression)
        """
        lr_pipe = Pipeline([
            ('scaler', StandardScaler()),
            ('lr', LogisticRegression(solver='liblinear', class_weight='balanced', max_iter=2000))
        ])
        lr_params = {'lr__C': [0.01, 0.1, 1, 10, 100]}

        lr_search = RandomizedSearchCV(
            lr_pipe, lr_params, n_iter=5, cv=5, scoring='accuracy', random_state=42, n_jobs=-1
        )
        lr_search.fit(self.X_train, self.y_train)
        self.lr_pipeline = lr_search.best_estimator_

    def train_rf_pipeline(self):
        """
        Pipeline: (Scaler) -> (RandomForestClassifier)
        """
        rf_pipe = Pipeline([
            ('scaler', StandardScaler()),
            ('rf', RandomForestClassifier(random_state=42))
        ])
        rf_params = {
            'rf__n_estimators': [50, 100, 150],
            'rf__max_depth': [5, 10, None],
            'rf__min_samples_split': [2, 5, 10],
            'rf__min_samples_leaf': [1, 2, 4]
        }

        rf_search = RandomizedSearchCV(
            rf_pipe, rf_params, n_iter=5, cv=5, scoring='accuracy', random_state=42, n_jobs=-1
        )
        rf_search.fit(self.X_train, self.y_train)
        self.rf_pipeline = rf_search.best_estimator_

    def evaluate_models(self):
        """
        Compares models on test data and selects the best one.
        """
        lr_preds = self.lr_pipeline.predict(self.X_test)
        rf_preds = self.rf_pipeline.predict(self.X_test)

        lr_acc = accuracy_score(self.y_test, lr_preds)
        rf_acc = accuracy_score(self.y_test, rf_preds)

        # Print classification reports
        print("\n=== Logistic Regression Report ===")
        print(classification_report(self.y_test, lr_preds))

        print("\n=== Random Forest Report ===")
        print(classification_report(self.y_test, rf_preds))

        # Pick the best model
        if lr_acc > rf_acc:
            self.final_model = self.lr_pipeline
            self.best_model_name = "LogisticRegression"
        else:
            self.final_model = self.rf_pipeline
            self.best_model_name = "RandomForest"

        # Save the best model and features
        joblib.dump(self.final_model, "model.pkl")
        joblib.dump(self.feature_names, "features.pkl")
        print(f"Saved best model: {self.best_model_name}")

        # Generate visualizations
        self.plot_comparison_chart(lr_preds, rf_preds)
        self.plot_confusion_matrix(lr_preds, "Logistic Regression")
        self.plot_confusion_matrix(rf_preds, "Random Forest")

    def plot_comparison_chart(self, lr_preds, rf_preds):
        """
        Bar chart comparing [Accuracy, Precision, Recall, F1] for LR vs RF.
        """
        metrics = ["Accuracy", "Precision", "Recall", "F1"]
        lr_scores = [
            accuracy_score(self.y_test, lr_preds),
            precision_score(self.y_test, lr_preds, zero_division=0),
            recall_score(self.y_test, lr_preds, zero_division=0),
            f1_score(self.y_test, lr_preds, zero_division=0)
        ]
        rf_scores = [
            accuracy_score(self.y_test, rf_preds),
            precision_score(self.y_test, rf_preds, zero_division=0),
            recall_score(self.y_test, rf_preds, zero_division=0),
            f1_score(self.y_test, rf_preds, zero_division=0)
        ]

        x = np.arange(len(metrics))
        width = 0.35

        plt.figure(figsize=(8, 6))
        plt.bar(x - width/2, lr_scores, width, label="Logistic Regression")
        plt.bar(x + width/2, rf_scores, width, label="Random Forest")

        plt.xticks(x, metrics)
        plt.ylabel("Score")
        plt.title("Model Performance Comparison")
        plt.legend()
        plt.tight_layout()
        plt.savefig("comparison_chart.png")
        plt.close()

    def plot_confusion_matrix(self, preds, model_name):
        disp = ConfusionMatrixDisplay.from_predictions(self.y_test, preds)
        disp.ax_.set_title(f'Confusion Matrix - {model_name}')
        plt.tight_layout()
        plt.savefig(f"cm_{model_name}.png")
        plt.close()

    def train_and_evaluate(self):
        self.load_data()
        self.train_lr_pipeline()
        self.train_rf_pipeline()
        self.evaluate_models()

if __name__ == "__main__":
    trainer = ModelTrainer()
    trainer.train_and_evaluate()
    print("Training complete. Best model saved.")
