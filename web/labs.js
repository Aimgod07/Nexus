const labs = {
  "Vectors and features": [
    "Feature vector",
    "Weighted coordinates",
    "Scalar prediction",
    "s = Σⱼ wⱼxⱼ",
    "Compute a weighted score for the first iris flower. Rescale one measurement and update its weight to preserve the score.",
  ],
  "Gradient descent": [
    "Weight w",
    "Loss gradient",
    "Updated weight",
    "wₜ₊₁ = wₜ − η∇L(wₜ)",
    "Fit a one-feature line to iris petal dimensions. Plot loss for three learning rates.",
  ],
  "Explore the iris dataset": [
    "150 flowers",
    "Four measurements",
    "Class comparison",
    "X has shape (150, 4)",
    "Draw a feature-pair plot for iris. Record one overlap and one clear separation.",
  ],
  "Train and test splits": [
    "Labeled samples",
    "Disjoint subsets",
    "Held-out score",
    "Training indices ∩ test indices = ∅",
    "Create an iris split and verify that the sample identifiers are disjoint.",
  ],
  "Nearest neighbors": [
    "Query flower",
    "Three neighbors",
    "Majority class",
    "ŷ = mode({yᵢ : i ∈ neighbors(x)})",
    "Classify the most ambiguous iris test example. Inspect the labels of its nearest neighbors.",
  ],
  "Precision and recall": [
    "Predicted labels",
    "Confusion counts",
    "Error measures",
    "Precision = TP/(TP+FP) · Recall = TP/(TP+FN)",
    "Treat one iris species as positive. Report its precision and recall alongside its sample count.",
  ],
  "Cross-validation": [
    "Training records",
    "Held-out folds",
    "Fold scores",
    "Mean score = (1/K) Σₖ scoreₖ",
    "Compare a constant classifier with nearest neighbors using the same stratified iris folds.",
  ],
  Backpropagation: [
    "Forward value",
    "Local derivatives",
    "Parameter gradient",
    "d(3x−1)²/dx = 6(3x−1)",
    "Use one real iris measurement as x. Check the analytical derivative against torch.autograd.",
  ],
  Attention: [
    "Queries and keys",
    "Normalized scores",
    "Weighted values",
    "Attention(Q,K,V) = softmax(QKᵀ/√dₖ)V",
    "Interpret the four iris measurements as a short sequence. Inspect attention weights before and after rescaling one measurement.",
  ],
  "Retrieval evaluation": [
    "Query",
    "Ranked documents",
    "Relevant hits",
    "Recall@k = |relevant ∩ top k| / |relevant|",
    "Use five real course-reference titles as documents. Write two queries and label relevance before scoring.",
  ],
  "Probability distributions": [
    "Class counts",
    "Normalized masses",
    "Expected value",
    "E[X] = Σₓ x p(x)",
    "Estimate iris class probabilities and compare them with the distribution of a deliberately imbalanced subset.",
  ],
  "Statistics and uncertainty": [
    "Observed lengths",
    "Mean and spread",
    "Sample comparison",
    "s² = Σᵢ(xᵢ−x̄)² / (n−1)",
    "Compute petal-length spread by iris species. Compare standard deviation and standard error.",
  ],
  "Numerical differentiation": [
    "Perturbed values",
    "Central difference",
    "Error estimate",
    "f′(x) ≈ (f(x+h)−f(x−h))/(2h)",
    "Evaluate a finite-difference gradient for a regression loss using iris petal data.",
  ],
  "Preprocessing and missing values": [
    "Training values",
    "Median estimate",
    "Filled features",
    "x′ = median(train column) when x is missing",
    "Mask five iris measurements. Fit an imputer on training data, then measure error on the masked values.",
  ],
  "Visual exploration": [
    "Feature pairs",
    "Class coloring",
    "Overlap regions",
    "Each marker maps one row to (xⱼ, xₖ)",
    "Build an iris scatter plot and identify one testable hypothesis about feature separation.",
  ],
  "Linear regression": [
    "Centered values",
    "Slope estimate",
    "Predicted length",
    "β = Σ(x−x̄)(y−ȳ)/Σ(x−x̄)²",
    "Predict iris petal width from length. Compare mean absolute error with a training-mean baseline.",
  ],
  "Classification and thresholds": [
    "Scores",
    "Decision threshold",
    "Predicted class",
    "ŷ = 1[p(y=1|x) ≥ τ]",
    "Fit a binary iris classifier. Compare false negatives at three thresholds.",
  ],
  "Unsupervised clustering": [
    "Unlabeled points",
    "Center assignment",
    "Updated centers",
    "μⱼ = mean({xᵢ : assignmentᵢ = j})",
    "Hide iris labels, cluster into three groups, then inspect how cluster membership overlaps the held-back labels.",
  ],
  "Decision trees": [
    "Measurements",
    "Threshold splits",
    "Leaf votes",
    "Gini impurity = 1 − Σₖ pₖ²",
    "Train a depth-two iris tree and explain one prediction by following its split rules.",
  ],
  "Random forests": [
    "Bootstrap samples",
    "Randomized trees",
    "Aggregated vote",
    "p̂(y|x) = mean of tree probability estimates",
    "Fit small and large forests to identical iris splits. Compare accuracy and prediction time.",
  ],
  "Support vector machines": [
    "Scaled features",
    "Margin boundary",
    "Decision score",
    "Linear score = wᵀx + b",
    "Fit a linear SVM to two iris species. Plot its boundary in two features and identify support vectors.",
  ],
  "Gradient boosting": [
    "Current model",
    "Residual fit",
    "Updated ensemble",
    "Fₘ(x) = Fₘ₋₁(x) + ηhₘ(x)",
    "Predict petal width with shallow boosted trees. Compare validation errors after successive stages.",
  ],
  "Feature engineering": [
    "Raw features",
    "Interaction column",
    "Fitted model",
    "x′ = [x₁, x₂, x₁x₂]",
    "Compare iris predictions with and without a petal-area feature under identical evaluation folds.",
  ],
  "Hyperparameter search": [
    "Candidate grid",
    "Validation folds",
    "Selected settings",
    "θ* = argmaxθ mean validation score(θ)",
    "Search three neighbor counts on training folds. Report a single final held-out result.",
  ],
  "Neural networks": [
    "Input features",
    "Nonlinear hidden layer",
    "Class logits",
    "z = W₂ReLU(W₁x+b₁)+b₂",
    "Build an iris classifier with one hidden layer. Compare it with a linear classifier.",
  ],
  "Convolutional networks": [
    "Pixel patch",
    "Shared kernel",
    "Feature map",
    "Output width = ⌊(W + 2P − K)/S⌋ + 1",
    "Use the built-in digits images. Apply one edge-like kernel and visualize the response for two digits.",
  ],
  "Recurrent networks": [
    "Sequence step",
    "Hidden update",
    "Sequence representation",
    "hₜ = tanh(Wₓxₜ + Wₕhₜ₋₁ + b)",
    "Treat digit image rows as a short sequence. Compare the final hidden vectors for two digits.",
  ],
  "Long short-term memory": [
    "Gates",
    "Cell update",
    "Hidden output",
    "cₜ = fₜ ⊙ cₜ₋₁ + iₜ ⊙ gₜ",
    "Feed a digit image row by row and inspect output shapes. Compare an LSTM and an RNN at equal hidden width.",
  ],
  Transformers: [
    "Input positions",
    "Masked attention",
    "Contextual outputs",
    "A causal mask blocks score(i,j) when j > i",
    "Construct a four-token sequence from lesson titles. Show that perturbing a future token leaves earlier causal outputs unchanged.",
  ],
  "Natural language processing": [
    "Lesson titles",
    "Vocabulary",
    "Sparse vectors",
    "Count(t,d) = number of occurrences of t in d",
    "Build a bag-of-words search over the academy’s real lesson titles. Inspect one failed query.",
  ],
  "Computer vision": [
    "Digits images",
    "Feature vectors",
    "Predicted digit",
    "8 × 8 pixels → 64 features",
    "Report held-out accuracy on the digits dataset. Visualize a misclassified image and its nearest training neighbor.",
  ],
  "Reinforcement learning": [
    "State and action",
    "Observed reward",
    "Discounted return",
    "Gₜ = rₜ + γGₜ₊₁",
    "Log transitions from a small local grid world. Compare two policies on identical start states.",
  ],
  "Generative language models": [
    "Prefix",
    "Token probabilities",
    "Sampled token",
    "P(x₁…xₙ) = ∏ₜ P(xₜ | x₁…xₜ₋₁)",
    "Train a count-based bigram baseline on original lesson titles. Compare samples at two temperatures.",
  ],
  "Embeddings and vector search": [
    "Query vector",
    "Similarity scores",
    "Nearest items",
    "cos(q,x) = qᵀx / (‖q‖ ‖x‖)",
    "Embed real lesson titles with TF–IDF. Compare the top three results with hand-labeled relevance.",
  ],
  "Fine-tuning": [
    "Pretrained encoder",
    "Task head",
    "Adapted predictions",
    "Frozen parameters receive no optimizer update",
    "Use digit images to compare a frozen feature layer and a trainable layer. Keep training and evaluation splits consistent.",
  ],
  "Bounded AI assistants": [
    "Learner query",
    "Validated lookup",
    "Grounded reply",
    "Number of tool calls ≤ configured limit",
    "Give the tutor a read-only lookup over actual lesson titles. Test unknown titles and empty queries.",
  ],
  "Deployment and MLOps": [
    "Versioned input",
    "Fitted pipeline",
    "Logged prediction",
    "Serving schema = training schema",
    "Package an iris pipeline with its feature ordering. Reject malformed input and measure a batch of requests.",
  ],
  "Responsible evaluation": [
    "Evaluation groups",
    "Outcome counts",
    "Uncertainty report",
    "Group accuracy = correct / sample count",
    "Compare per-class recall on real digits. Include each class’s sample size and document limitations.",
  ],
};
function labView(l) {
  const lab = labs[l.title];
  if (!lab || l.course !== "ml") return "";
  return (
    '<h2>Concept diagram</h2><div class="diagram">' +
    lab
      .slice(0, 3)
      .map(esc)
      .map((x) => "<span>" + x + "</span>")
      .join(icon("arrow", 15)) +
    "</div><pre>" +
    esc(lab[3]) +
    "</pre><h2>Applied project</h2><p>" +
    esc(lab[4]) +
    "</p>"
  );
}
