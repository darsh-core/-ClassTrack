function getAppConfig() {
  const version = String(process.env.VERSION || 'production').trim();
  const notifyEnabled = String(process.env.NOTIFY || '').trim().toLowerCase() === 'true';

  return {
    version,
    isTrial: version.toLowerCase() === 'trial',
    notifyEnabled,
    fallbackSmsNumber: '9442211279',
  };
}

module.exports = {
  getAppConfig,
};
