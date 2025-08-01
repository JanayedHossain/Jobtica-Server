const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
var admin = require("firebase-admin");
app.use(express.json());
require("dotenv").config();
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
app.use(cors());

const decoded = Buffer.from(process.env.FB_SERVICE_KEY, "base64").toString(
  "utf8"
);
const serviceAccount = JSON.parse(decoded);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@jobtica.vtxqymz.mongodb.net/?retryWrites=true&w=majority&appName=Jobtica`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer")) {
    return res.status(401).send({ message: "Unauthorized Access" });
  }
  const token = authHeader.split(" ")[1];

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.decoded = decoded;
    next();
  } catch (error) {
    return res.status(401).send({ message: "Unauthorized Access" });
  }
};

const verifyTokenEmail = (req, res, next) => {
  if (req.query.email !== req.decoded.email) {
    return res.status(403).send({ message: "Forbidden Access" });
  }
  next();
};

async function run() {
  try {
    // await client.connect();
    const database = client.db("JobticaDB");
    const usersCollection = database.collection("users");
    const worksCollection = database.collection("works");
    const paymentRequestsCollection = database.collection("payment-requests");
    const messageCollection = database.collection("messages");


    app.post("/create-user", verifyFirebaseToken, async (req, res) => {
      const userData = req.body;
      const email = userData.email;

      const result = await usersCollection.updateOne(
        { email },
        { $set: userData },
        { upsert: true }
      );

      res.send(result);
    });

    app.get(
      "/user-role",
      verifyFirebaseToken,
      verifyTokenEmail,
      async (req, res) => {
        const email = req.decoded.email;
        const user = await usersCollection.findOne({ email });
        res.send(user);
      }
    );

    app.post(
      "/works",
      verifyFirebaseToken,
      verifyTokenEmail,
      async (req, res) => {
        const result = await worksCollection.insertOne(req.body);
        res.send(result);
      }
    );

    app.get(
      "/works",
      verifyFirebaseToken,
      verifyTokenEmail,
      async (req, res) => {
        const email = req.query.email;

        const result = await worksCollection
          .find({ userEmail: email })
          .toArray();

        res.send(result);
      }
    );

    app.delete("/works/:id", verifyFirebaseToken, async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await worksCollection.deleteOne(query);
      res.send(result);
    });

    app.put("/works/:id", verifyFirebaseToken, async (req, res) => {
      const id = req.params.id;
      const updated = req.body;
      const result = await worksCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updated }
      );
      res.send(result);
    });
    app.get("/users", verifyFirebaseToken, async (req, res) => {
      const role = req.query.role;
      const users = await usersCollection.find({ role }).toArray();
      res.send(users);
    });

    app.patch("/users/:id", verifyFirebaseToken, async (req, res) => {
      const id = req.params.id;
      const { isVerified } = req.body;

      const result = await usersCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { isVerified: isVerified } }
      );

      res.send(result);
    });

    app.post(
      "/payment-request",
      verifyFirebaseToken,
      verifyTokenEmail,
      async (req, res) => {
        const { employeeEmail, month, year } = req.body;
        const existingRequest = await paymentRequestsCollection.findOne({
          employeeEmail,
          month: month,
          year: year,
        });

        if (existingRequest) {
          return res.send({
            success: false,
            message: "Payment request already exists for this month and year",
          });
        }
        const paymenetRequest = await paymentRequestsCollection.insertOne(
          req.body
        );
        res.send(paymenetRequest);
      }
    );

    app.get("/details/:id", verifyFirebaseToken, async (req, res) => {
      const id = new ObjectId(req.params.id);
      const userInfo = await usersCollection.findOne({ _id: id });
      const userEmail = userInfo.email;
      const userPaymentHistory = await paymentRequestsCollection
        .find({ employeeEmail: userEmail, status: "paid" })
        .toArray();
      res.send({
        paymentHistory: userPaymentHistory,
        photo: userInfo.photo,
        name: userInfo.name,
        designation: userInfo.designation,
      });
    });

    app.get(
      "/payment-details",
      verifyFirebaseToken,
      verifyTokenEmail,
      async (req, res) => {
        const currentHr = req.query.email;
        const result = await paymentRequestsCollection
          .find({ requestedByHREmail: currentHr })
          .toArray();
        res.send(result);
      }
    );

    app.get(
      "/payment-history",
      verifyFirebaseToken,
      verifyTokenEmail,
      async (req, res) => {
        const currentEmployee = req.query.email;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 5;
        const skip = (page - 1) * limit;

        const totalCount = await paymentRequestsCollection.countDocuments({
          employeeEmail: currentEmployee,
          status: "paid",
        });

        const result = await paymentRequestsCollection
          .find({ employeeEmail: currentEmployee, status: "paid" })
          .sort({ year: 1, month: 1 })
          .skip(skip)
          .limit(limit)
          .toArray();

        res.send({ data: result, totalCount });
      }
    );

    app.get("/work-records", verifyFirebaseToken, async (req, res) => {
      const result = await worksCollection.find({}).toArray();
      res.send(result);
    });

    app.get("/all-employees", async (req, res) => {
      const query = {
        $or: [
          { $and: [{ isVerified: true }, { role: "employee" }] },
          { role: "hr" },
        ],
      };
      const result = await usersCollection.find(query).toArray();
      res.send(result);
    });

    app.patch("/update-user/:id", verifyFirebaseToken, async (req, res) => {
      const id = req.params.id;
      const updateData = req.body;

      const query = { _id: new ObjectId(id) };
      const update = { $set: updateData };

      const result = await usersCollection.updateOne(query, update);
      res.send(result);
    });

    app.get(
      "/payroll",
      verifyFirebaseToken,
      verifyTokenEmail,
      async (req, res) => {
        const result = await paymentRequestsCollection.find({}).toArray();
        res.send(result);
      }
    );

    app.patch("/payroll/pay/:id", verifyFirebaseToken, async (req, res) => {
      const id = req.params.id;
      const { transactionId } = req.body;

      const updateFields = {
        paymentDate: new Date(),
        status: "paid",
      };

      if (transactionId) {
        updateFields.transactionId = transactionId;
      }

      const result = await paymentRequestsCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updateFields }
      );
      res.send(result);
    });

    app.get(
      "/employee-overview",
      verifyFirebaseToken,
      verifyTokenEmail,
      async (req, res) => {
        const email = req.query.email;

        const totalWorks = await worksCollection.countDocuments({
          userEmail: email,
        });

        const payments = await paymentRequestsCollection
          .find({ employeeEmail: email })
          .sort({ year: -1, month: -1 })
          .toArray();

        const totalPayments = payments.filter((p) => p.status === "paid");
        const pendingPayments = payments.filter((p) => p.status === "pending");

        res.send({
          totalWorks,
          totalPayments,
          pendingPayments,
        });
      }
    );

    app.post('/add-message', async (req, res) => {
      const result = await messageCollection.insertOne(req.body)
      res.send(result)
    })
    app.get('/show-message', verifyFirebaseToken, verifyTokenEmail, async (req, res) => {
      const result = await messageCollection.find({}).toArray()
      res.send(result)
    })


    app.post("/create-payment-intent", async (req, res) => {
      const { salary } = req.body;

      const paymentIntent = await stripe.paymentIntents.create({
        amount: salary * 100,
        currency: "usd",
        payment_method_types: ["card"],
      });

      res.send({ clientSecret: paymentIntent.client_secret });
    });
  } finally {
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Jobtica server is running");
});

app.listen(port, () => {
  console.log(`Server running on port ${port}
`);
});
