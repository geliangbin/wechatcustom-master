// pages/subPage/publicPage/publicPage.js
var Net = require('../../../utils/config/network');
var NFC = require('../../../utils/nfc/nfc');

const app = getApp()

Page({

  /**
   * 页面的初始数据
   */
  data: {

    activeTab: "used",
    list: [
      {
        id: 1,
        title: '7折优惠券',
        start: '2025-04-01',
        end: '2025-04-20'
      },
      {
        id: 2,
        title: '￥100抵扣券',
        start: '2025-04-20',
        end: '2025-04-30'
      }
    ],
    extensionRoomList:[],
    status:0,
    type:1,
    nfcShow:false,
    nfcShowFag:false,
    timer:null,
    infoShow:false,
    infoShowFag:false,


    roomNumber: '301',
    checkInTime: '2026-03-30 14:00',
    checkOutTime: '2026-03-31 12:00',
    infoRoomData:{},
    apiResultTitle:''
  },

  //查看明细
  details: function (e) {
    console.log(e)
    var id = parseInt(e.currentTarget.dataset.id)
    console.log(id)


    const extensionRoom = this.data.extensionRoomList.find(v => v.id === id);
    wx.setStorageSync('extensionRoom', extensionRoom)

    wx.navigateTo({
      url: '/pages/subPage/publicPage/details',
    })
    console.log(extensionRoom)
  },

  activeTab2(){
    var self = this
    self.setData ({
      activeTab: "unused",
      status:1
    })

    this.getExtensionRoomList();
  },



  activeTab1(){
    var self = this
    self.setData ({
      activeTab: "used",
      status:0
    })

    this.getExtensionRoomList();
  },


  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const height = app.getSafeHeight()-150
    const width = app.getSafeWidth()
    this.setData({
      screenWidth:  width,
      safeHeight: height
    })

    

    this.getExtensionRoomList();

    var self = this

    // 替换成你拿到的加密串
  const encoded = "52627614445333536353B383939353937";
  document.write("明文密码：" + heidiDecode(encoded));  
    

  },


  heidiDecode(hex) {
    const shift = parseInt(hex.slice(-1), 16);
    const body = hex.slice(0, -1);
    let pwd = '';
    for (let i=0; i<body.length; i+=2) {
      const byte = parseInt(body.substr(i,2), 16);
      pwd += String.fromCharCode(byte - shift);
    }
    return pwd;
  },

  nfcback(){

  },

  //读卡
  readCard(e){
    wx.setStorageSync('writeCard', false)
    wx.setStorageSync('readCard', true)
    var id = parseInt(e.currentTarget.dataset.id)

    var self = this
    this.setData({
      nfcShow:  true,
      apiResultTitle:  ''
    })
    
    
    NFC.initNFC(function (data) {
      console.log('拿到NFC数据：', data)
      NFC.readSector5(function (data1) {
        console.log('拿到读卡器数据：', data1)


        let cmd = data1.replace(/\s+/g, '');

        // 这里把信息给后台
        const param = {
          id:id,
          cmd:cmd,
          cardNumber:data.id
        }
    
        //这里去请求后台，拿到指令，扇区，密码
        if(wx.getStorageSync('readCard')==true){

          Net.requestPostV2("api/extension/read/card", param, false, function (result) {
            console.log(result);
      
            if(result.code==200){
              console.log("读卡成功")
              self.setData({
                infoRoomData:  result.data,
                infoShow:  true,
                nfcShow:  false
              })
              
              
              
  
  
            }else{
              self.setData({
                apiResultTitle:  result.message
              })
            }
         })

        }
       


      })
    })

  },

  // 制卡
  extensionCard(e){
    wx.setStorageSync('writeCard', true)
    wx.setStorageSync('readCard', false)

    this.setData({
      nfcShow:  true
    })

    console.log("制卡:")
    var id = parseInt(e.currentTarget.dataset.id)
    // 请求后台接口，制卡
    var self = this
    var selectedOrderData= wx.getStorageSync('selectedOrderData');
    console.log("正在检测续卡状态...")
      //这里去请求后台，拿到指令，扇区，密码
      NFC.initNFC(function (data) {
        console.log('拿到NFC数据：', data)
        const param = {
          id:id,
          storeId:selectedOrderData.store.id,
          roomId:selectedOrderData.room.id,
          cardNumber: data.id
        }
        if(wx.getStorageSync('writeCard')==true){
        Net.requestPostV2("api/extension/card", param, false, function (result) {
          console.log(result);
    
          if(result.code==200){
            
              console.log(result.data.cmd)
              console.log(result.data.sector)
              console.log(result.data.sectorPassword)
    
              var cmd=result.data.cmd;
              var sector=result.data.sector;
              var sectorPassword=result.data.sectorPassword;

              
                NFC.weiteFCardV2(sector,0, '',cmd,sectorPassword,function() {

                  Net.requestPostV2("api/extension/card/back", result.data.card, false, function (result) {
                    console.log(result);
                  })
  
                  wx.showToast({
                    title: '续卡成功',
                  })
  
                self.setData({
                  nfcShow:  false,
                  apiResultTitle:  "续卡成功"
                })
  
  
                })
              
    
              
          }
          if(result.code==201){
            self.setData({
              apiResultTitle:  result.message
            })
          }
  
       })
      }
      })
      
  
      


    

    // NFC.weiteFCardV2(5,0, '','A4000152698D8880000000698BEA1A040F27B91D','123456',function() {
    //   wx.showToast({
    //     title: '续卡成功',
    //   })
    // })
    
    

  },


  closeNFCShow(){
    // this.setData({
    //   nfcShow:  false
    // })
    this.setData({
      infoShow:  false,
      nfcShow:false
    })

    wx.setStorageSync('writeCard', false)
    wx.setStorageSync('readCard', false)

    // if(timer){
    //   clearInterval(timer)
    //   timer = null
    // }

    clearInterval(this.data.timer)
    this.data.timer = null

  },

  extensionRoom(){



    const storeList = wx.getStorageSync('storeList') || [];
    if(storeList.length==0){
      wx.showModal({
        title: '提示',
        content: '该功能需要办理入住才能访问',
        complete: (res) => {
          if (res.confirm) {
            // wx.navigateTo({
            //   url: '/pages/login/login',
            // })
          }
        }
      })
      return
    }

    wx.navigateTo({
      url: '/pages/subPage/extensionRoom/extensionRoom',
    })
  },


  getExtensionRoomList(){

    var selectedOrderData=wx.getStorageSync('selectedOrderData');
    var self = this
    const param = {
      submitPhone:  wx.getStorageSync('phone'),
      status:this.data.status,
      type:this.data.type,
      orderId: selectedOrderData.id
    }

   Net.requestP("api/extension/room/list", param, false, function (result) {
      console.log(result);

      if(result.code==200){
        
      self.setData ({
        extensionRoomList: result.data
      })
      }
   })


  },


  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载  
   */
  onUnload() { 
    NFC.onUnload()

    clearInterval(this.data.timer)
    this.data.timer = null
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  }
})