// import mongoose from 'mongoose';

// export const dbConnection = () => {
//     mongoose.connect('mongodb://localhost:27017/redkalam')
//         .then(() => {console.log('Connected to db!')})
//         .catch(err => console.error(`Error occured while connection db: ${err}`));
// }

import mongoose from "mongoose";

export const dbConnection = async () => {
    try {
        await mongoose.connect("mongodb://localhost:27017/redkalam");

        console.log("Connected to db!");
    } catch (error) {
        console.error(
            `Error occurred while connecting to db: ${error.message}`
        );

        throw error;
    }
};