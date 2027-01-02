# Puranic Quiz

A bilingual quiz on the Ramayana, the Mahabharata, the Puranas and Kerala legends, in Malayalam (മലയാളം) and English. 64 questions are included, and teachers or families can load their own questions from a JSON file.

**Live demo:** https://itsmefaijas.github.io/puranic-quiz/

## Features

- Malayalam, English or both on screen
- Topics: Ramayana, Mahabharata, Puranas, Kerala (Onam, Parashurama, Ezhuthachan)
- 5, 10, 20 or all questions, in random order with shuffled options, at easy, medium, hard or all levels
- Play on your own, against the clock (20 seconds, extra points for speed) or as two teams taking turns
- One 50:50 per game, keyboard answers (1–4 or A–D, Enter for next)
- Question of the day, the same for everyone, remembered for the day
- Retry only the questions you got wrong; best score per topic is kept
- Print a question sheet with an answer key for a class or family quiz night
- Write your own questions in English and Malayalam on the page, play them, and download them as a quiz file
- Right answer shown after each pick, full review at the end, share your score
- Load your own quiz file; it is checked and any mistakes are explained

## Question file format

```json
{
  "title": { "en": "My quiz", "ml": "എന്റെ ക്വിസ്" },
  "questions": [
    { "id": "q1", "category": "Ramayana",
      "question": { "en": "Who wrote the Ramayana?", "ml": "രാമായണം രചിച്ചത് ആര്?" },
      "options": [{ "en": "Valmiki", "ml": "വാല്മീകി" }, { "en": "Vyasa", "ml": "വ്യാസൻ" }],
      "answer": 0, "level": "easy" }
  ]
}
```

`answer` is the position of the right option, counting from 0. `level` (easy, medium or hard) is optional. Plain strings work too.

## Run locally

The page loads `questions.json`, so run a small server such as `npx serve .`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
