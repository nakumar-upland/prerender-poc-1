function logInfo(message, extra) {
  if (extra) {
    console.log(message, extra);
    return;
  }
  console.log(message);
}

function logError(message, extra) {
  if (extra) {
    console.error(message, extra);
    return;
  }
  console.error(message);
}

module.exports = {
  logInfo,
  logError
};
