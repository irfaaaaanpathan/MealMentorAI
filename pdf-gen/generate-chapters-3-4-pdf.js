import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function generatePDF(htmlFileName, pdfFileName) {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  const htmlPath = path.resolve(__dirname, '..', htmlFileName);
  const pdfPath = path.resolve(__dirname, '..', pdfFileName);

  console.log(`Loading HTML from: ${htmlPath}`);
  await page.goto(`file:///${htmlPath.replace(/\\/g, '/')}`, {
    waitUntil: 'networkidle0'
  });

  console.log(`Generating PDF: ${pdfFileName}...`);
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    margin: {
      top: '0.8in',
      right: '0.9in',
      bottom: '0.8in',
      left: '1.25in'
    },
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `
      <div style="width:100%; text-align:center; font-size:10px; font-family:'Times New Roman', serif; color:#555;">
        <span class="pageNumber"></span>
      </div>
    `
  });

  console.log(`✅ ${pdfFileName} generated successfully at: ${pdfPath}`);
  await browser.close();
}

async function main() {
  await generatePDF('MealMentor_AI_Chapter_3.html', 'MealMentor_AI_Chapter_3.pdf');
  await generatePDF('MealMentor_AI_Chapter_4.html', 'MealMentor_AI_Chapter_4.pdf');
  console.log('🎉 Both Chapter 3 and Chapter 4 PDFs generated successfully!');
}

main().catch(err => {
  console.error('Error generating chapter PDFs:', err);
  process.exit(1);
});
