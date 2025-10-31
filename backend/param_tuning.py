import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split, RandomizedSearchCV
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score, 
    classification_report, ConfusionMatrixDisplay
)

def load_data():
    """
    Example: Breast cancer dataset for binary classification
    Splits into train and test sets.
    """
    data = load_breast_cancer()
    X = pd.DataFrame(data.data, columns=data.feature_names)
    y = data.target  # 0 or 1

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    return X_train, X_test, y_train, y_test


def train_models(X_train, X_test, y_train, y_test):
    """
    Trains Logistic Regression & Random Forest (with hyperparameter tuning via RandomizedSearchCV),
    then evaluates both, displaying metrics in percentage.
    """
    # 1) Logistic Regression
    lr = LogisticRegression(
        C=1.0, solver='liblinear', class_weight='balanced', max_iter=1000
    )
    lr.fit(X_train, y_train)
    lr_preds = lr.predict(X_test)

    # 2) Random Forest + Hyperparameter Tuning
    rf_params = {
        'n_estimators': [50, 100, 200],
        'max_depth': [5, 10, 20, None],
        'min_samples_split': [2, 5, 10],
        'min_samples_leaf': [1, 2, 4],
        'max_features': ['sqrt', 'log2']
    }
    rf = RandomForestClassifier(random_state=42)
    rf_search = RandomizedSearchCV(
        estimator=rf,
        param_distributions=rf_params,
        n_iter=10,
        cv=5,
        scoring='accuracy',
        random_state=42,
        n_jobs=-1
    )
    rf_search.fit(X_train, y_train)
    best_rf = rf_search.best_estimator_
    rf_preds = best_rf.predict(X_test)

    # Evaluate & Visualize
    evaluate_and_visualize(
        y_test,
        lr_preds,
        rf_preds,
        modelA='Logistic Regression',
        modelB='Random Forest'
    )


def evaluate_and_visualize(y_true, predsA, predsB, modelA, modelB):
    """
    Evaluate model predictions, create bar charts in percentages, and confusion matrices.
    """
    # Calculate metrics for each model
    metricsA = compute_metrics(y_true, predsA)  # dict of raw float scores [0..1]
    metricsB = compute_metrics(y_true, predsB)

    # Print text reports
    print(f"\n=== {modelA} Classification Report ===")
    print(classification_report(y_true, predsA))

    print(f"=== {modelB} Classification Report ===")
    print(classification_report(y_true, predsB))

    # Visualization: side-by-side comparison in %
    plot_bar_comparison(metricsA, metricsB, modelA, modelB)

    # Confusion Matrices
    plot_confusion_matrix(y_true, predsA, modelA)
    plot_confusion_matrix(y_true, predsB, modelB)


def compute_metrics(y_true, y_pred):
    """
    Return a dict with accuracy, precision, recall, F1
    on a scale of 0..1 (raw floats).
    """
    return {
        'Accuracy': accuracy_score(y_true, y_pred),
        'Precision': precision_score(y_true, y_pred, zero_division=0),
        'Recall': recall_score(y_true, y_pred, zero_division=0),
        'F1': f1_score(y_true, y_pred, zero_division=0)
    }


def plot_bar_comparison(metricsA, metricsB, modelA, modelB):
    """
    Creates a bar plot comparing Accuracy, Precision, Recall, F1
    for both models, but converted to percentages.
    """
    metric_names = list(metricsA.keys())  # ['Accuracy','Precision','Recall','F1']

    # Convert all metrics from 0..1 to 0..100
    modelA_scores = [metricsA[m] * 100 for m in metric_names]
    modelB_scores = [metricsB[m] * 100 for m in metric_names]

    x = np.arange(len(metric_names))
    width = 0.35

    plt.figure(figsize=(8, 6))
    plt.bar(x - width/2, modelA_scores, width, label=modelA)
    plt.bar(x + width/2, modelB_scores, width, label=modelB)

    plt.xticks(x, metric_names)
    plt.ylim([0, 100])  # from 0% to 100%
    plt.ylabel('Percentage (%)')
    plt.title('Comparison of Classification Metrics')
    plt.legend()
    plt.tight_layout()
    plt.savefig("comparison_metrics.png")
    #plt.show()


def plot_confusion_matrix(y_true, y_pred, model_name):
    """
    Plot the confusion matrix for given predictions and save it as a PNG file.
    """
    disp = ConfusionMatrixDisplay.from_predictions(y_true, y_pred)
    disp.ax_.set_title(f'Confusion Matrix - {model_name}')
    plt.tight_layout()
    plt.savefig(f"cm_{model_name.replace(' ', '_')}.png")
  #  plt.show()


if __name__ == "__main__":
    X_train, X_test, y_train, y_test = load_data()
    train_models(X_train, X_test, y_train, y_test)
