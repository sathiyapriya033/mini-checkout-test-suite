const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command:
      'node -e "const http=require(\'http\'),fs=require(\'fs\'),path=require(\'path\'),mime={\'.html\':\'text/html\',\'.css\':\'text/css\',\'.js\':\'text/javascript\'};http.createServer((req,res)=>{const cleanPath=req.url===\'/\'?\'/index.html\':req.url.split(\'?\')[0];const filePath=path.join(process.cwd(),path.normalize(cleanPath));fs.readFile(filePath,(err,data)=>{if(err){res.writeHead(404);res.end(\'Not found\');return;}res.writeHead(200,{\'Content-Type\':mime[path.extname(filePath)]||\'application/octet-stream\'});res.end(data);});}).listen(4173,\'127.0.0.1\')"',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
});
