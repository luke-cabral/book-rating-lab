const books = [
  { title: 'Jade City', author: 'Fonda Lee', actual: 5.0, score: 3.88, fold: 1 },
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', actual: 4.0, score: 4.12, fold: 1 },
  { title: 'Lord of the Flies', author: 'William Golding', actual: 2.0, score: 1.97, fold: 2 },
  { title: 'A Tale of Two Cities', author: 'Charles Dickens', actual: 3.75, score: 3.21, fold: 2 },
  { title: 'The Secret History', author: 'Donna Tartt', actual: 5.0, score: 4.42, fold: 4 },
  { title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', actual: 4.5, score: 3.23, fold: 4 },
];
const results = { current: [], authors: [] };
const metrics = ['all_unequal', 'over_1', 'exactly_0.75', 'favorite_vs_good'];

async function loadResults() {
  const response = await fetch('metrics_by_repeat.csv');
  const csv = await response.text();
  for (const line of csv.trim().split('\n').slice(1)) {
    const [key, repeat, model, metric, credit, pairs] = line.trim().split(',');
    const byRepeat = (results[key][metrics.indexOf(metric)] ??= []);
    const row = (byRepeat[Number(repeat) - 1] ??= [Number(pairs), 0, 0]);
    row[model === 'reference' ? 1 : 2] = Number(credit);
  }
}
const $ = (id) => document.getElementById(id);

function lines(count, draw) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('');
}
const jackets = [
  '<circle cx="104" cy="176" r="51" fill="#f6cc76"/><path fill="#65a888" d="M0 203L45 151 93 200 161 135 200 174V291H0Z"/><path fill="#1f7e64" d="M0 179L66 207 122 171 200 201V291H0Z"/><path fill="#05372f" d="M0 234L35 205V181H50V211L80 223V185H90V163H99V146H103V163H112V185H123V214L154 199V174H172V201L200 218V291H0Z"/>',
  '<g fill="none" stroke="#dfae65" stroke-width="1.7">' +
    lines(
      9,
      (i) =>
        '<path d="M' +
        (13 + 10 * i) +
        ' 130L105 ' +
        (194 + 6 * i) +
        'L' +
        (197 - 10 * i) +
        ' 130"/>',
    ) +
    '<rect x="16" y="11" width="174" height="270"/><rect x="22" y="17" width="162" height="258"/></g><path fill="#ffd790" d="M105 132L112 160 132 166 112 172 105 200 98 172 78 166 98 160Z"/>',
  '<circle cx="104" cy="176" r="54" fill="#f2a737"/><path d="M0 188Q66 235 120 200T200 202V291H0Z" fill="#51282a"/><g stroke="#43282b" stroke-width="5" fill="none"><path d="M80 222Q101 174 89 147Q59 141 34 175M89 147Q106 127 141 157M89 147Q79 125 52 127M89 147Q116 146 130 181"/></g>',
  '<circle cx="131" cy="170" r="41" fill="#bb4f36"/><path d="M0 184L22 165 42 187H64V134L72 112 80 134V184H110L130 168 152 185H200V291H0Z" fill="#514333"/><path d="M0 212H200V251H0Z" fill="#356468"/>' +
    lines(6, (i) => '<path d="M22 ' + (217 + i * 5) + 'H' + (72 + i * 20) + '" stroke="#e8bf76"/>'),
  '<g stroke="#dfb987" fill="none" stroke-width="2.5"><path d="M45 148H164L104 116Z M47 158H162 M44 230H164 M33 238H175"/>' +
    lines(6, (i) => '<rect x="' + (49 + i * 20) + '" y="165" width="10" height="58" rx="2"/>') +
    '</g>',
  '<g fill="none" stroke="#496344" stroke-width="2">' +
    lines(
      9,
      (i) => '<ellipse cx="104" cy="184" rx="' + (60 - i * 5) + '" ry="' + (55 - i * 5) + '"/>',
    ) +
    '</g><path fill="#31574a" d="M77 222Q97 202 86 195Q65 171 85 154Q125 132 124 170L135 184H125Q125 202 111 201L117 222Z"/>',
];
let round = 0,
  wins = 0;
function currentBooks() {
  return books.slice(round * 2, round * 2 + 2);
}
function showPair() {
  $('pair').textContent = 'Pair ' + (round + 1) + ' of 3';
  document.querySelectorAll('.steps i').forEach((el, i) => el.classList.toggle('lit', i <= round));
  $('picks').replaceChildren();
  currentBooks().forEach((book, i) => {
    const id = round * 2 + i;
    const button = document.createElement('button');
    button.className = 'bookChoice';
    button.setAttribute('aria-label', 'Choose ' + book.title + ' by ' + book.author);
    button.innerHTML =
      '<span class="cover c' +
      id +
      '"><svg aria-hidden="true" viewBox="0 0 200 291">' +
      jackets[id] +
      '</svg><span class="ttl">' +
      book.title +
      '</span><span class="by">' +
      book.author +
      '</span></span><span class="tag">Pick ' +
      (i ? 'B' : 'A') +
      '</span>';
    button.onclick = () => reveal(i);
    $('picks').append(button);
  });
  $('response').className = 'prompt';
  $('response').textContent = 'Pick the book you think I liked more.';
}
function reveal(choice) {
  const pair = currentBooks();
  const actual = Number(pair[1].actual > pair[0].actual);
  const predicted = Number(pair[1].score > pair[0].score);
  if (choice === actual) wins++;
  document.querySelectorAll('.bookChoice').forEach((button, i) => {
    button.disabled = true;
    const tag = button.querySelector('.tag');
    tag.classList.toggle('win', i === actual);
    tag.textContent = 'My rating ' + pair[i].actual + ' / 5';
    const label = document.createElement('span');
    label.className = 'readout';
    label.textContent = 'Model ' + pair[i].score.toFixed(2) + ' / 5';
    button.append(label);
  });
  const final = round === 2;
  const summary = choice === actual ? 'You got it.' : 'I preferred the other book.';
  const result = predicted === actual ? 'The model got it right.' : 'The model missed this one.';
  const next = document.createElement('button');
  next.className = 'filled';
  next.textContent = final ? 'Start over' : 'Next pair →';
  next.onclick = () => {
    round = (round + 1) % 3;
    if (round === 0) wins = 0;
    showPair();
    $('picks').firstChild.focus({ preventScroll: true });
  };
  $('response').className = 'prompt answered';
  $('response').innerHTML =
    '<div><strong>' +
    summary +
    '</strong> ' +
    result +
    (final ? '<br>You got ' + wins + ' out of 3. The model got 2.' : '') +
    '</div>';
  $('response').append(next);
  next.focus({ preventScroll: true });
}
let split = 'authors';
function updateResults() {
  const index = $('metric').selectedIndex;
  const rows = results[split][index];
  for (let m = 0; m < 2; m++) {
    const percent = (100 * rows.reduce((sum, row) => sum + row[m + 1] / row[0], 0)) / rows.length;
    $('s' + m).textContent = percent.toFixed(1) + '%';
    $('b' + m).style.width = percent + '%';
  }
  const wins = rows.filter((row) => row[1] > row[2]).length;
  const ties = rows.filter((row) => row[1] === row[2]).length;
  $('difference').textContent =
    'The original model ranked more pairs correctly in ' +
    (wins === 20 ? 'all 20' : wins + ' of the 20') +
    ' splits.' +
    (ties ? ' Tied in ' + ties + '.' : '');
  $('info').textContent =
    split === 'authors'
      ? 'I kept all my ratings for each author in the same fold. The model had to predict my tastes without seeing how I rated that author.'
      : 'I split books at random. Other books by the same author could appear in training.';
  for (const key of ['current', 'authors']) $(key).setAttribute('aria-pressed', key === split);
}
showPair();
loadResults()
  .then(() => {
    for (const key of ['current', 'authors'])
      $(key).onclick = () => {
        split = key;
        updateResults();
      };
    $('metric').onchange = updateResults;
    updateResults();
    document
      .querySelectorAll('#results button, #results select')
      .forEach((el) => (el.disabled = false));
  })
  .catch(() => {
    $('difference').textContent =
      'Open the demo on GitHub Pages or serve the docs folder locally to load the results.';
  });
