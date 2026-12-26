# Puranic Quiz

A bilingual quiz on the Ramayana, the Mahabharata, the Puranas and Kerala legends, in Malayalam (മലയാളം) and English. 34 questions are included, and teachers or families can load their own questions from a JSON file.

**Live demo:** https://itsmefaijas.github.io/puranic-quiz/

## Features

- Malayalam, English or both on screen
- Topics: Ramayana, Mahabharata, Puranas, Kerala (Onam, Parashurama, Ezhuthachan)
- 5, 10, 20 or all questions, in random order with shuffled options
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
      "answer": 0 }
  ]
}
```

`answer` is the position of the right option, counting from 0. Plain strings work too.

## Run locally

The page loads `questions.json`, so run a small server such as `npx serve .`. Tests: `node --test`.

## License

MIT © Faijas Thacharakkal
