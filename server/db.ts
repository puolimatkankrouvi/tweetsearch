import mongoose from "mongoose";
import os from "os";
import InMemoryDatabaseAccessor from "./inMemoryDatabaseAccessor";
import { createCatsTweetSearch, createTestTweetSearch } from "./tests/testData";

const inMemoryDatabaseAccessor = new InMemoryDatabaseAccessor();

const connectInMemoryDatabase = async () => {

    const inMemoryDatabase = await inMemoryDatabaseAccessor.getOrCreateInMemoryDatabase();
    const inMemoryDatabaseConnectionString = inMemoryDatabase.getUri();
    await mongoose.connect(inMemoryDatabaseConnectionString, {            
        /*
            Fixes a problem with mongoose version 9.10.x and above
            During the connection handshake, the MongoDB driver sends a metadata document to the server describing the client. The server rejects the handshake because the driver sub-document is missing.
            Passing the real os module in bypasses that lookup, so the metadata gets built correctly.
        */
        runtimeAdapters: { os },
    });
}

const connectNormalDatabase = async () => {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    const connectionString = process.env.CONNECTION_STRING || "";
    await mongoose.connect(connectionString);
}

const connect = async () => {
    mongoose.set("strictQuery", true);

    if (inTestEnvironment()) {
        await connectInMemoryDatabase();
        return;
    }
    
    await connectNormalDatabase();
};

const closeInMemoryDatabase = async () => {
    await mongoose.disconnect();

    const inMemoryDatabase = await inMemoryDatabaseAccessor.getOrCreateInMemoryDatabase();
    await inMemoryDatabase.stop();
};

const addTestDataToInMemoryDatabase = async () => {
    await createTestTweetSearch();
    await createCatsTweetSearch();
};

const clearInMemoryDatabase = async () => {
    const collections = mongoose.connection.collections;

    for (const collectionKey in collections) {
        await collections[collectionKey].deleteMany({});
    }
};

function inTestEnvironment() {
    return process.env.NODE_ENV === "test";
}

export default {
    connect,
    addTestDataToInMemoryDatabase,
    clearInMemoryDatabase,
    closeInMemoryDatabase,
}
