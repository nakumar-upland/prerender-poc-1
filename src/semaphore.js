class Semaphore {
  constructor(maxConcurrent) {
    this.maxConcurrent = maxConcurrent;
    this.active = 0;
    this.queue = [];
  }

  async use(fn) {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }

  acquire() {
    if (this.active < this.maxConcurrent) {
      this.active += 1;
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      this.queue.push(resolve);
    }).then(() => {
      this.active += 1;
    });
  }

  release() {
    this.active -= 1;
    const next = this.queue.shift();
    if (next) {
      next();
    }
  }
}

module.exports = {
  Semaphore
};
