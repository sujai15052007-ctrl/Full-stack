const openrouter=require('.../config/openrouter')

const askAI=async(req,res)=>{
    try{
        const {prompt}=req.body
        if(!prompt){
            return res.status(400).json({error:'Prompt is required'})
        }
        const response=await openrouter.generate({
            model:'gpt-4o-mini',
            prompt:prompt,
            max_tokens:1000
        })
        res.json({response:response.data})
    }catch(error){
        console.error('Error in askAI:',error)
        res.status(500).json({error:'Internal server error'})
    }
}

module.exports={askAI}  