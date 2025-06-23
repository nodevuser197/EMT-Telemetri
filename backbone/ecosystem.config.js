module.exports = {
  apps: [
    {
      name: 'websocket-server',
      script: './Websocket/wsServer.js'
    },
    {
      name: 'timing-test',
      script: './TimingTest/main.js'
    }
  ]
};
        PORT: 3000
      },
      log_file: './logs/websocket-combined.log',
      out_file: './logs/websocket-out.log',
      error_file: './logs/websocket-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    },
    {
      name: 'timing-test',
      script: './TimingTest/main.js',
      cwd: __dirname,
      instances: 1,
      autorestart: false,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production'
      },
      log_file: './logs/timing-combined.log',
      out_file: './logs/timing-out.log',
      error_file: './logs/timing-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    }
  ]
};
