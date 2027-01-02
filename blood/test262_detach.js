// Capture the original intrinsic before a test can replace it.
var $262 = {
    detachArrayBuffer: Function.prototype.call.bind(ArrayBuffer.prototype.transfer)
};
