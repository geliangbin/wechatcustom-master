// pages/elevator/index.js
var Net = require('../../utils/config/network');
Page({

  /**
   * 页面的初始数据
   */
  data: {

    qrcodeContent:'123',
    timer: null,
    endTime: null,
    mu:1
  },




  // 获取电梯命令
  getElevatrorCmd(){

    var self=this;
    var param = {}

    var selectedOrderData=wx.getStorageSync('selectedOrderData')

    param = {
      storeId: selectedOrderData.storeId,
      type:'01',
      orderId:selectedOrderData.id
    }
   Net.requestP("api/elevator/cmd", param, false, function (result) {
      console.log(result);

      if(result.code==200){

        self.setData({
          qrcodeContent: result.data
        })
          
      }
   })


  },

  startCountdown() {
    this.timer = setInterval(() => {
      let now = Date.now();
      let seconds = Math.max(0, Math.floor((this.endTime - now) / 1000));

      // console.log(seconds)

      // ⏰ 倒计时结束
      if (seconds <= 0) {
        //clearInterval(this.timer);
        this.getElevatrorCmd(); // 👉 调接口

        this.endTime = Date.now() + 5 * 60 * 1000;
      }

    }, 1000);
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {

    this.getElevatrorCmd()

    // 5分钟后时间点
    this.endTime = Date.now() + 5 * 60 * 1000;

    this.startCountdown();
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
    if (this.timer) {
      clearInterval(this.timer);
    }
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