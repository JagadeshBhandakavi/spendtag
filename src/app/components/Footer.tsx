export function Footer() {
  return (
    <footer className="mt-28 border-t border-line sm:mt-36">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-5 py-10 text-[13.5px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>
          <span className="font-medium text-fg">SpendTag</span> · transaction tagging with text preprocessing, TF-IDF, Naive Bayes and Logistic Regression.
        </p>
        <p className="text-faint">Trained on synthetic SMS examples · no messages are stored.</p>
      </div>
    </footer>
  )
}
