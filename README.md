# Book Rating Lab

[Try three predictions](https://luke-cabral.github.io/book-rating-lab/)

I wanted to know if my recommender could find books I’d like by authors I hadn’t read. On 130 of my ratings, it ranked 73.3% of unequal pairs correctly. When I kept each author’s books in the same fold, that dropped to 69.5%.

This repo contains the evaluation and a demo using saved predictions. I kept my full reading history and the training data private.

Run `python evaluate.py` to recalculate the averages from the saved counts and `python -m unittest` to run the tests. To try the demo locally, run `python -m http.server 8000 --directory docs` and open http://localhost:8000.
