const express = require('express');
const cors = require('cors');
//🍁 Firebase Admin SDK
const admin = require('firebase-admin');
const serviceAccount = require('./serviceKey.json');
// env
require('dotenv').config();

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
const port = 3000;

app.use(cors());
app.use(express.json()); // server জেনো json data রিসিভ করতে পারে তাই এই ফাংশন

//🍁 Firebase Admin SDK
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const uri = `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@graphcodeit.1bzo799.mongodb.net/?appName=graphcodeit`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

//🍁 middleware func /tokenVerify
const verifyToken = async (req, res, next) => {
  // console.log(req.headers.authorization);
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).send({
      message: 'unauthorized access. Token not found!',
    });
  }
  const token = authorization.split(' ')[1];

  try {
    await admin.auth().verifyIdToken(token);
    next();
  } catch (error) {
    res.status(401).send({
      message: 'unauthorized access.',
    });
  }
};

async function run() {
  try {
    // await client.connect();

    //  🔰 ( Database & Collection ) To get data from the server --> start
    const db = client.db('model-db');
    const modelCollection = db.collection('models');
    const downloadCollection = db.collection('downloads');

    // find -----> get all data
    // findOne ---> get single data

    //  🔰To get & find data from the server(mongodb) --> start
    app.get('/models', async (req, res) => {
      const result = await modelCollection.find().toArray();
      res.send(result);
    });

    // findOne ---> get single data
    app.get('/models/:id', verifyToken, async (req, res) => {
      const { id } = req.params;
      const objectId = new ObjectId(id);
      const result = await modelCollection.findOne({ _id: objectId });

      // উপরের ২ লাইন একলাইনে লেখা যায়
      // const result = await modelCollection.findOne({ _id: new ObjectId(id) });

      res.send({
        success: true,
        result,
      });
    });

    // post method
    //  insertOne
    //  insertMany
    // 💥 Post and insertOne to put data on the server

    app.post('/models', async (req, res) => {
      const data = req.body;
      // console.log(data)
      const result = await modelCollection.insertOne(data); // mongodb তে data পাঠাতে
      res.send({
        success: true,
        result,
      });
    });

    //PUT
    //updateOne
    //updateMany
    // 🌀 put and updateOne to put data on the server

    app.put('/models/:id', async (req, res) => {
      const { id } = req.params;
      const data = req.body;
      // console.log(id)
      // console.log(data)
      const objectId = new ObjectId(id);
      const filter = { _id: objectId };
      const update = {
        $set: data,
      };

      const result = await modelCollection.updateOne(filter, update);

      res.send({
        success: true,
        result,
      });
    });

    // delete
    // deleteOne
    // deleteMany
    // ❌delete and deleteOne to remove data on the server

    app.delete('/models/:id', async (req, res) => {
      const { id } = req.params;
      //    const objectId = new ObjectId(id)
      // const filter = {_id: objectId}
      const result = await modelCollection.deleteOne({ _id: new ObjectId(id) });

      res.send({
        success: true,
        result,
      });
    });

    // ❄️  latest 6 data from backend for home page
    // get
    // find

    app.get('/latest-models', async (req, res) => {
      const result = await modelCollection
        .find()
        .sort({ created_at: 'desc' })
        .limit(6)
        .toArray();

      console.log(result);

      res.send(result);
    });

    // ❄️  latest 6 data from backend for home page
    // get
    // find

    app.get('/my-models', verifyToken, async (req, res) => {
      const email = req.query.email;
      const result = await modelCollection
        .find({ created_by: email })
        .toArray();

      res.send(result);
    });

    app.post('/downloads/:id', async (req, res) => {
      const data = req.body;
      // console.log(data)
      const id = req.params.id;
      const result = await downloadCollection.insertOne(data); // mongodb তে data পাঠাতে
      // downloads counted
      const filter = { _id: new ObjectId(id) };
      const update = {
        $inc: {
          downloads: 1,
        },
      };
      const downloadCounted = await modelCollection.updateOne(filter, update);
      res.send(result, downloadCounted);
    });

    app.get('/my-downloads', verifyToken, async (req, res) => {
      const email = req.query.email;
      const result = await downloadCollection
        .find({ downloads: email }) // mongodb থেকে data পেতে। তারপর ui তে দেখাতে
        .toArray();

      res.send(result);
    });

    // 🔍 search
    app.get('/search', async (req, res) => {
      const search_text = req.query.search;
      const result = await modelCollection
        .find({ name: { $regex: search_text, $options: 'i' } })
        .toArray();
      res.send(result);
    });

    // Send a ping to confirm a successful connection
    // await client.db('admin').command({ ping: 1 });
    console.log(
      'Pinged your deployment. You successfully connected to MongoDB!'
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

// just server running check
app.get('/', (req, res) => {
  res.send('Server is running fine!');
});

// port চলবে
app.listen(port, () => {
  console.log(`Server is listening on port ${port}`);
});
