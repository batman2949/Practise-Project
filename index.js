const express = require('express');
const app = express();
const route = require("./route");
const dotenv = require("dotenv");
dotenv.config();
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { Annotation, StateGraph } = require("@langchain/langgraph");
const { ChatGroq } = require("@langchain/groq");
const PORT = process.env.PORT || 3000;

app.listen(PORT,()=>{
    console.log(`Server is running on port ${PORT}`);
})

app.use("/route",route);

app.use(express.json());


// app.post("/llm", async (req, res) => {
//     try {
//         const { prompt } = req.body;

//         const model = new ChatGoogleGenerativeAI({
//             model: "gemini-2.5-flash"
//         });

//         const result = await model.invoke(prompt);

//         res.status(200).json({
//             response: result.content
//         });

//     } catch (error) {
//         console.error(error);

//         res.status(500).json({
//             error: "Something went wrong"
//         });
//     }
// });

const llm = new ChatGroq({
            model: "openai/gpt-oss-120b",
            temperature: 0,
            maxTokens: 100,
            maxRetries: 2,
        });

// State Definition
const State = Annotation.Root({
    prompt_input: Annotation,
    aiMsg: Annotation,
});

// Node
const callLLM = async (state) => {
    console.log("Current State:", state);

    const response = await llm.invoke([
        {
            role: "system",
            content:
                "You are an assistant and your name is Jarvis. If you don't know the answer, don't provide incorrect information.",
        },
        {
            role: "user",
            content: state.prompt_input,
        },
    ]);

    return {
        aiMsg: response.content,
    };
};

// Graph
const graph = new StateGraph(State)
    .addNode("agent", callLLM)
    .addEdge("__start__", "agent")
    .addEdge("agent", "__end__")
    .compile();

app.post("/llm", async (req, res) => {
    try {
        console.log(req.body)
        const{ prompt_input } = req.body;
        const response = await graph.invoke({prompt_input:prompt_input});
        return res.status(200).json(response);

        
        // const { prompt } = req.body;

        // const messages = [{
        //     role:"system",
        //     content:"You are Jarvis, a helpful assistant that helps users with their queries. . If you don't know the answer, say 'I don't know' instead of making up an answer."
        // },
        // {
        //     role:"user",
        //     content:"What is the name of the  Bat i have?"
        // },
        // {
        //     role:"assistant",
        //     content:"Name of the Bat is Batman. "
        // },{
        //     role:"user",
        //     content: prompt
        // }]

        // const llm = new ChatGroq({
        //     model: "openai/gpt-oss-120b",
        //     temperature: 0,
        //     maxTokens: 100,
        //     maxRetries: 2,
        // });

        // const result = await llm.invoke(messages);

        // res.status(200).json({
        //     response: result.content
        // });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: "Something went wrong"
        });
    }
});
 


app.get("/",(req,res)=>{
    return res.status(200).send("Hello World, hi");
})