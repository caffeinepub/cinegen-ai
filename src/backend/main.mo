import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import Text "mo:core/Text";

actor {
  type GenerationStatus = {
    #pending;
    #completed : Text;
  };

  type VideoGeneration = {
    prompt : Text;
    title : Text;
    status : GenerationStatus;
  };

  type FeaturedVideo = {
    title : Text;
    description : Text;
    url : Text;
  };

  let generations = Map.empty<Principal, VideoGeneration>();
  let featuredVideos = Map.empty<Text, FeaturedVideo>();

  public shared ({ caller }) func createGeneration(prompt : Text, title : Text) : async () {
    let generation : VideoGeneration = {
      prompt;
      title;
      status = #pending;
    };
    generations.add(caller, generation);
  };

  public query ({ caller }) func getAllGenerations() : async [VideoGeneration] {
    generations.values().toArray();
  };

  public query ({ caller }) func getFeaturedVideos() : async [FeaturedVideo] {
    featuredVideos.values().toArray();
  };

  public shared ({ caller }) func addFeaturedVideo(title : Text, description : Text, url : Text) : async () {
    let video : FeaturedVideo = {
      title;
      description;
      url;
    };
    featuredVideos.add(title, video);
  };

  // Authorization component initialization stub
  public shared ({ caller }) func _initializeAccessControlWithSecret(secret : Text) : async () {
    // No-op: access control handled at frontend level for this app
    ();
  };
};
