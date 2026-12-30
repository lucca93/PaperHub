WorkerScript.onMessage = function (order) {
    const end = Date.now() + order.ms
    while (Date.now() < end) {}
}
