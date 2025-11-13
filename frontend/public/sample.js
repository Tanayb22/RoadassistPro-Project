// app.post('/api/register', async (req, res) => {
//   try {
//     const { username, email, password } = req.body;
    
//     // Check if user already exists
//     const existingUser = await User.findOne({ 
//       $or: [{ email }, { username }] 
//     });
    
//     if (existingUser) {
//       return res.status(400).json({ 
//         success: false, 
//         message: 'User already exists with this email or username' 
//       });

//     // validate phone number
//     const phoneRegex = /^[0-9]{10}$/;
//     if (!phoneRegex.test(phone)) {
//         return res.status(400).json({
//             success: false,
//             message: 'Please enter a valid 10-digit phone number'
//     });
//     }
      