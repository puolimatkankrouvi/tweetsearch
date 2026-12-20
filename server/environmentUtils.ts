function inTestEnvironment() {
    return process.env.NODE_ENV === "test";
}

function inProdEnvironment() {
    return process.env.NODE_ENV === "production";
}

export {
    inTestEnvironment,
    inProdEnvironment
}
