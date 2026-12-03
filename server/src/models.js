import mongoose from 'mongoose';
const exhibitSchema=new mongoose.Schema({code:{type:String,unique:true,required:true},title:{type:String,required:true},artist:{type:String,required:true},year:String,category:String,room:String,duration:{type:Number,default:4},image:{type:String,required:true},description:{type:String,required:true},story:String},{timestamps:true});
const feedbackSchema=new mongoose.Schema({name:{type:String,maxlength:80},rating:{type:Number,min:1,max:5,required:true},message:{type:String,required:true,maxlength:2000}},{timestamps:true});
export const Exhibit=mongoose.model('Exhibit',exhibitSchema);export const Feedback=mongoose.model('Feedback',feedbackSchema);
