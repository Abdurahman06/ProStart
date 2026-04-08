const bcrypt = require('bcrypt');
bcrypt.hash('password', 10).then(hash => {
  console.log('New hash:', hash);
  process.exit(0);
});
