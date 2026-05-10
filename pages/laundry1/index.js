var Net = require('../../utils/config/network');
const app = getApp()
var windWidth = wx.getSystemInfoSync().windowWidth;




// pages/laundry/index.js
Page({

  /**
   * 页面的初始数据
   */
  data: {
    qrcodeContent:'11',
    cmdList:[],
    screenWidth: 300,
    safeHeight: 300,
    keyType:2,
    selectId:0
    
  },

  hotelChanage(e){
    var self=this;
    const index = e.detail.current
    const hotel = this.data.cmdList[index]
    console.log(hotel)

    self.setData({
      qrcodeContent: hotel.cmd
    })

    console.log(hotel.cmd)
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    var selectedOrderData=wx.getStorageSync('selectedOrderData');
    var self=this;
    var param = {}

    param = {
      storeId: selectedOrderData.storeId,
      type:8
    }
   Net.requestP("api/lock/public/cmd", param, false, function (result) {
      console.log(result);

      if(result.code==200){
        if(result.data.length>=1){

          console.log(result.data[0].cmd)
          self.setData({
            qrcodeContent: result.data[0].cmd,
            selectId:result.data[0].id
          })
        }

        console.log(result.data)

        self.setData({
          cmdList: result.data
        })
          
      }
   })


   const height = app.getSafeHeight()
    this.setData({
      screenWidth: windWidth,
      safeHeight: height
    })


  },

  refresh(){

    var selectedOrderData=wx.getStorageSync('selectedOrderData');

    var self=this;
    var param = {}

    param = {
      storeId: selectedOrderData.storeId,
      roomId: self.data.selectId
    }
   Net.requestP("api/lock/public/refresh/cmd", param, false, function (result) {
      console.log(result);

      if(result.code==200){
        if(result.data.length>=1){
          self.setData({
            qrcodeContent: result.data[0].cmd,
            selectId:result.data[0].id
          })
        }

        console.log(result.data)

        self.setData({
          cmdList: result.data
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