# 2027 Bingo Card Maker

Type your goals, get a 5x5 bingo card to download and share. A tiny experiment from [iammei.com](https://iammei.com).

**Try it:** https://bingo.iammei.com/

## What's in it

- A card drawn on canvas that updates as you type, saved as a 1080×1350 PNG
- Tap-to-add ideas, or fill the rest in one go, and a shuffle button
- Tap a square to stamp it done, with a celebration for five in a row
- Three color themes
- Sharing through the Web Share API, which leads on phones
- Keyboard and screen reader access to every square
- No accounts or backend: goals stay in your browser

## Run it

Plain HTML, CSS and JavaScript, with nothing to install or build.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deployment

GitHub Pages serves the root of `main`, so a push is a deploy.

## License

[MIT](LICENSE)
