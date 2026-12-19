export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.end(
    JSON.stringify({
      ok: true,
      application: 'A Journey of Wonder',
      mode: 'hosted frontend with cached public content',
    }),
  );
}
