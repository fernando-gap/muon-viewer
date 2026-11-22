import express from 'express'
import cors from 'cors'
import { Readable } from 'stream';

const app = express()
const port = 3000

app.use(cors())

app.get('/', async (req, res) => {
   const remotePdfUrl = 'https://eppg.fgv.br/sites/default/files/teste.pdf';

  try {
    const response = await fetch(remotePdfUrl);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="document.pdf"');

    const nodeStream = Readable.fromWeb(response.body);
    nodeStream.pipe(res);

    // Handle stream errors mid-transfer
    nodeStream.on('error', (err) => {
      console.error('Stream error:', err);
      if (!res.headersSent) {
        res.status(500).end('Error streaming PDF');
      }
    });

  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).send('Internal server error');
  }
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
